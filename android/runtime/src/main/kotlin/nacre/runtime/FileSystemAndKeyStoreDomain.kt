// Async background-thread services for FileSystem (application.fileSystem) and AndroidKeyStore (application.keyStore).
package nacre.runtime

import android.app.Application
import android.content.res.AssetManager
import android.os.Build
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyInfo
import android.security.keystore.KeyProperties
import org.json.JSONArray
import org.json.JSONObject
import java.io.FileNotFoundException
import java.io.IOException
import java.nio.file.AccessDeniedException
import java.nio.file.DirectoryNotEmptyException
import java.nio.file.FileAlreadyExistsException
import java.nio.file.FileVisitResult
import java.nio.file.Files
import java.nio.file.InvalidPathException
import java.nio.file.LinkOption
import java.nio.file.NoSuchFileException
import java.nio.file.NotDirectoryException
import java.nio.file.Path
import java.nio.file.Paths
import java.nio.file.ReadOnlyFileSystemException
import java.nio.file.SimpleFileVisitor
import java.nio.file.StandardCopyOption
import java.nio.file.attribute.BasicFileAttributes
import java.security.KeyStore as JavaKeyStore
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.SecretKeyFactory
import javax.crypto.spec.GCMParameterSpec

internal object NacreFileSystem

internal object FileSystemHelpers {
    const val ASSETS = "/android_asset/app"
    const val ASSET_ROOT = "app"

    private val PHRASES = mapOf(
        "NotFoundError" to "no such file or directory",
        "NotAllowedError" to "permission denied",
        "InvalidModificationError" to "something already exists at the destination",
        "NoModificationAllowedError" to "read-only",
        "TypeMismatchError" to "not the expected kind of path",
        "QuotaExceededError" to "no space left on the device",
    )

    fun errorName(e: Throwable): String = when (e) {
        is NoSuchFileException, is FileNotFoundException -> "NotFoundError"
        is AccessDeniedException -> "NotAllowedError"
        is FileAlreadyExistsException, is DirectoryNotEmptyException -> "InvalidModificationError"
        is ReadOnlyFileSystemException -> "NoModificationAllowedError"
        is NotDirectoryException, is InvalidPathException -> "TypeMismatchError"
        is IOException -> {
            val text = e.message ?: ""
            when {
                "ENOSPC" in text || "No space left" in text -> "QuotaExceededError"
                "EROFS" in text || "Read-only file system" in text -> "NoModificationAllowedError"
                "EISDIR" in text || "Is a directory" in text -> "TypeMismatchError"
                "EACCES" in text || "Permission denied" in text -> "NotAllowedError"
                else -> "OperationError"
            }
        }
        else -> "OperationError"
    }

    fun failure(op: String, path: String, e: Throwable): JSONObject {
        val name = errorName(e)
        val detail = e.message ?: e.javaClass.simpleName
        val error = JSONObject()
            .put("name", name)
            .put("message", "$op: ${PHRASES[name] ?: "failed"}: $path")
            .put("exception", e.javaClass.simpleName)
            .put("detail", detail)
        return JSONObject().put("@error", error)
    }
}

internal class FileSystemDomain(host: DomainHost) : Domain(host) {

    override val classes: Map<Class<*>, String> = mapOf(
        NacreFileSystem::class.java to "FileSystem",
        Application::class.java to "Application",
    )

    private val work: ExecutorService = Executors.newCachedThreadPool { r ->
        Thread(r, "nacre-fs").apply { isDaemon = true }
    }

    private val assets: AssetManager get() = host.app.assets

    override fun callObject(target: Any, name: String, args: List<*>, objects: List<Any?>): Any? {
        if (target is Application && name == "@fileSystem") return NacreFileSystem
        return NOT_MINE
    }

    override fun read(target: Any, name: String): String? {
        if (target !== NacreFileSystem) return null
        val path = when (name) {
            "files" -> host.app.filesDir.absolutePath
            "noBackupFiles" -> host.app.noBackupFilesDir.absolutePath
            "cache" -> host.app.cacheDir.absolutePath
            "assets" -> FileSystemHelpers.ASSETS
            else -> return null
        }
        return JSONObject.quote(path)
    }

    override fun callAsync(target: Any, name: String, args: List<*>, objects: List<Any?>, callId: Int): Boolean {
        if (target !== NacreFileSystem) return false
        val first = args.getOrNull(0) as? String ?: return false
        val second = args.getOrNull(1)
        val op: () -> Unit = when (name) {
            "readText" -> ({ host.settle.json(callId, JSONObject.quote(NacreBlob.decodeUtf8(readBytes(first)))) })
            "readBytes" -> ({ host.settle.bytes(callId, readBytes(first)) })
            "writeText" -> {
                val text = second as? String ?: return false
                ({ write(first, text.toByteArray(Charsets.UTF_8)); done(callId) })
            }
            "writeBytes" -> {
                val data = (objects.getOrNull(1) as? NacreBlob)?.data ?: return false
                ({ write(first, data); done(callId) })
            }
            "exists" -> ({ host.settle.json(callId, exists(first).toString()) })
            "stat" -> ({ host.settle.json(callId, stat(first).toString()) })
            "makeDirectory" -> ({ makeDirectory(first); done(callId) })
            "readDirectory" -> ({ host.settle.json(callId, JSONArray(readDirectory(first)).toString()) })
            "remove" -> ({ remove(first); done(callId) })
            "move" -> {
                val to = second as? String ?: return false
                ({ move(first, to); done(callId) })
            }
            "copy" -> {
                val to = second as? String ?: return false
                ({ copy(first, to); done(callId) })
            }
            else -> return false
        }
        work.execute {
            try {
                op()
            } catch (e: Throwable) {
                host.settle.json(callId, FileSystemHelpers.failure(name, first, e).toString())
            }
        }
        return true
    }

    override fun close() {
        work.shutdown()
    }

    private fun done(callId: Int) = host.settle.json(callId, "null")

    private fun assetName(path: String): String? {
        val normalized = Paths.get(path).normalize().toString()
        if (normalized == FileSystemHelpers.ASSETS) return FileSystemHelpers.ASSET_ROOT
        if (normalized.startsWith("${FileSystemHelpers.ASSETS}/")) {
            return FileSystemHelpers.ASSET_ROOT + normalized.substring(FileSystemHelpers.ASSETS.length)
        }
        return null
    }

    private fun readOnly(): Nothing = throw ReadOnlyFileSystemException()
    private fun diskPath(path: String): Path = Paths.get(path)

    private fun readBytes(path: String): ByteArray {
        val asset = assetName(path)
        if (asset != null) return assets.open(asset).use { it.readBytes() }
        return Files.readAllBytes(diskPath(path))
    }

    private fun write(path: String, data: ByteArray) {
        if (assetName(path) != null) readOnly()
        val target = diskPath(path)
        val parent = target.toAbsolutePath().parent ?: throw NoSuchFileException(path)
        val temp = Files.createTempFile(parent, ".${target.fileName}.", ".tmp")
        try {
            Files.write(temp, data)
            Files.move(temp, target, StandardCopyOption.ATOMIC_MOVE, StandardCopyOption.REPLACE_EXISTING)
        } catch (e: Throwable) {
            Files.deleteIfExists(temp)
            throw e
        }
    }

    private fun exists(path: String): Boolean {
        val asset = assetName(path) ?: return Files.exists(diskPath(path))
        return assetIsFile(asset) || assetIsDirectory(asset)
    }

    private fun stat(path: String): JSONObject {
        val asset = assetName(path)
        if (asset != null) {
            if (assetIsFile(asset)) {
                val size = assets.open(asset).use { it.readBytes().size }
                return JSONObject().put("size", size).put("isDirectory", false).put("modified", JSONObject.NULL)
            }
            if (assetIsDirectory(asset)) {
                return JSONObject().put("size", 0).put("isDirectory", true).put("modified", JSONObject.NULL)
            }
            throw FileNotFoundException(asset)
        }
        val attrs = Files.readAttributes(diskPath(path), BasicFileAttributes::class.java)
        return JSONObject()
            .put("size", attrs.size())
            .put("isDirectory", attrs.isDirectory)
            .put("modified", attrs.lastModifiedTime().toMillis())
    }

    private fun makeDirectory(path: String) {
        if (assetName(path) != null) readOnly()
        Files.createDirectories(diskPath(path))
    }

    private fun readDirectory(path: String): List<String> {
        val asset = assetName(path)
        if (asset != null) {
            if (assetIsDirectory(asset)) return assets.list(asset)?.toList() ?: emptyList()
            if (assetIsFile(asset)) throw NotDirectoryException(path)
            throw FileNotFoundException(asset)
        }
        return Files.newDirectoryStream(diskPath(path)).use { stream -> stream.map { it.fileName.toString() } }
    }

    private fun remove(path: String) {
        if (assetName(path) != null) readOnly()
        val target = diskPath(path)
        if (!Files.exists(target, LinkOption.NOFOLLOW_LINKS)) throw NoSuchFileException(path)
        Files.walkFileTree(target, object : SimpleFileVisitor<Path>() {
            override fun visitFile(file: Path, attrs: BasicFileAttributes): FileVisitResult {
                Files.delete(file)
                return FileVisitResult.CONTINUE
            }
            override fun postVisitDirectory(dir: Path, exc: IOException?): FileVisitResult {
                if (exc != null) throw exc
                Files.delete(dir)
                return FileVisitResult.CONTINUE
            }
        })
    }

    private fun move(from: String, to: String) {
        if (assetName(from) != null || assetName(to) != null) readOnly()
        Files.move(diskPath(from), diskPath(to))
    }

    private fun copy(from: String, to: String) {
        if (assetName(to) != null) readOnly()
        val target = diskPath(to)
        val asset = assetName(from)
        if (asset != null) {
            copyAsset(asset, target)
            return
        }
        val source = diskPath(from)
        if (!Files.isDirectory(source)) {
            Files.copy(source, target)
            return
        }
        Files.walkFileTree(source, object : SimpleFileVisitor<Path>() {
            override fun preVisitDirectory(dir: Path, attrs: BasicFileAttributes): FileVisitResult {
                Files.createDirectory(target.resolve(source.relativize(dir)))
                return FileVisitResult.CONTINUE
            }
            override fun visitFile(file: Path, attrs: BasicFileAttributes): FileVisitResult {
                Files.copy(file, target.resolve(source.relativize(file)))
                return FileVisitResult.CONTINUE
            }
        })
    }

    private fun copyAsset(asset: String, target: Path) {
        if (assetIsFile(asset)) {
            if (Files.exists(target, LinkOption.NOFOLLOW_LINKS)) throw FileAlreadyExistsException(target.toString())
            assets.open(asset).use { Files.copy(it, target) }
            return
        }
        if (!assetIsDirectory(asset)) throw FileNotFoundException(asset)
        Files.createDirectory(target)
        for (child in assets.list(asset) ?: emptyArray()) copyAsset("$asset/$child", target.resolve(child))
    }

    private fun assetIsFile(asset: String): Boolean = try {
        assets.open(asset).close()
        true
    } catch (_: IOException) {
        false
    }

    private fun assetIsDirectory(asset: String): Boolean = assets.list(asset)?.isNotEmpty() == true
}

internal object KeyStoreHelpers {
    const val PROVIDER = "AndroidKeyStore"
    const val TRANSFORMATION = "AES/GCM/NoPadding"
    const val GCM_IV_BYTES = 12
    const val GCM_TAG_BYTES = 16
    const val GCM_TAG_BITS = 128

    fun securityLevelName(level: Int): String? = when (level) {
        KeyProperties.SECURITY_LEVEL_SOFTWARE -> "software"
        KeyProperties.SECURITY_LEVEL_TRUSTED_ENVIRONMENT -> "trustedEnvironment"
        KeyProperties.SECURITY_LEVEL_STRONGBOX -> "strongBox"
        KeyProperties.SECURITY_LEVEL_UNKNOWN_SECURE -> "unknownSecure"
        KeyProperties.SECURITY_LEVEL_UNKNOWN -> "unknown"
        else -> null
    }

    fun requireAlias(value: Any?, where: String = "KeyStore"): String {
        val alias = value as? String
        if (alias.isNullOrEmpty()) throw NacreTypeError("$where: alias must be a non-empty string")
        return alias
    }
}

internal class KeyStoreDomain(host: DomainHost) : Domain(host) {

    override val classes: Map<Class<*>, String> = mapOf(
        Application::class.java to "Application",
        JavaKeyStore::class.java to "KeyStore",
    )

    private val worker: ExecutorService = Executors.newSingleThreadExecutor { r ->
        Thread(r, "nacre.keystore").apply { isDaemon = true }
    }

    private var store: JavaKeyStore? = null

    private fun keyStore(): JavaKeyStore {
        var existing = store
        if (existing == null) {
            existing = JavaKeyStore.getInstance(KeyStoreHelpers.PROVIDER).apply { load(null) }
            store = existing
        }
        return existing
    }

    override fun close() {
        worker.shutdownNow()
    }

    override fun callObject(target: Any, name: String, args: List<*>, objects: List<Any?>): Any? {
        if (target is Application && name == "@keyStore") return keyStore()
        return NOT_MINE
    }

    override fun callAsync(
        target: Any,
        name: String,
        args: List<*>,
        objects: List<Any?>,
        callId: Int,
    ): Boolean {
        if (target !is JavaKeyStore) return false
        when (name) {
            "generateKey" -> {
                val alias = KeyStoreHelpers.requireAlias(args.getOrNull(0), name)
                val keySize = (args.getOrNull(1) as? Number)?.toInt()
                    ?: throw NacreTypeError("$name: expected integer keySize")
                val overwrite = args.getOrNull(2) as? Boolean
                    ?: throw NacreTypeError("$name: expected boolean overwrite")
                runAsync(callId, name) {
                    val ks = keyStore()
                    if (!overwrite && ks.containsAlias(alias)) {
                        host.settle.reject(callId, "InvalidModificationError",
                                           "$name: key alias '$alias' already exists")
                        return@runAsync
                    }
                    val generator = KeyGenerator.getInstance(
                        KeyProperties.KEY_ALGORITHM_AES, KeyStoreHelpers.PROVIDER,
                    )
                    val spec = KeyGenParameterSpec.Builder(
                        alias,
                        KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT,
                    )
                        .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                        .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                        .setKeySize(keySize)
                        .setRandomizedEncryptionRequired(true)
                        .build()
                    generator.init(spec)
                    generator.generateKey()
                    host.settle.json(callId, "null")
                }
            }
            "hasKey" -> {
                val alias = KeyStoreHelpers.requireAlias(args.getOrNull(0), name)
                runAsync(callId, name) {
                    val ks = keyStore()
                    val exists = ks.containsAlias(alias) &&
                        ks.entryInstanceOf(alias, JavaKeyStore.SecretKeyEntry::class.java)
                    host.settle.json(callId, if (exists) "true" else "false")
                }
            }
            "deleteKey" -> {
                val alias = KeyStoreHelpers.requireAlias(args.getOrNull(0), name)
                runAsync(callId, name) {
                    val ks = keyStore()
                    if (ks.containsAlias(alias)) ks.deleteEntry(alias)
                    host.settle.json(callId, "null")
                }
            }
            "aliases" -> {
                runAsync(callId, name) {
                    val ks = keyStore()
                    val arr = JSONArray()
                    val e = ks.aliases()
                    while (e.hasMoreElements()) arr.put(e.nextElement())
                    host.settle.json(callId, arr.toString())
                }
            }
            "getKeyInfo" -> {
                val alias = KeyStoreHelpers.requireAlias(args.getOrNull(0), name)
                runAsync(callId, name) {
                    val ks = keyStore()
                    val key = ks.getKey(alias, null) as? SecretKey
                    if (key == null) {
                        host.settle.json(callId, "null")
                        return@runAsync
                    }
                    val factory = SecretKeyFactory.getInstance(key.algorithm, KeyStoreHelpers.PROVIDER)
                    val info = factory.getKeySpec(key, KeyInfo::class.java) as KeyInfo
                    val securityLevel: Any = if (Build.VERSION.SDK_INT >= 31) {
                        KeyStoreHelpers.securityLevelName(info.securityLevel) ?: "unknown"
                    } else {
                        JSONObject.NULL
                    }
                    @Suppress("DEPRECATION")
                    val insideSecure = if (Build.VERSION.SDK_INT >= 31) {
                        info.securityLevel == KeyProperties.SECURITY_LEVEL_TRUSTED_ENVIRONMENT ||
                            info.securityLevel == KeyProperties.SECURITY_LEVEL_STRONGBOX
                    } else {
                        info.isInsideSecureHardware
                    }
                    host.settle.json(
                        callId,
                        JSONObject()
                            .put("keySize", info.keySize)
                            .put("isInsideSecureHardware", insideSecure)
                            .put("securityLevel", securityLevel)
                            .toString(),
                    )
                }
            }
            "encrypt" -> {
                val alias = KeyStoreHelpers.requireAlias(args.getOrNull(0), name)
                val dataBlob = objects.getOrNull(1) as? NacreBlob
                    ?: throw NacreTypeError("$name: expected a Blob for data")
                val aadBlob = objects.getOrNull(2)?.let {
                    it as? NacreBlob ?: throw NacreTypeError("$name: expected a Blob for aad")
                }
                val plain = dataBlob.data
                val aad = aadBlob?.data
                runAsync(callId, name) {
                    val ks = keyStore()
                    val key = ks.getKey(alias, null) as? SecretKey
                    if (key == null) {
                        host.settle.reject(callId, "NotFoundError",
                                           "$name: key alias '$alias' was not found")
                        return@runAsync
                    }
                    val cipher = Cipher.getInstance(KeyStoreHelpers.TRANSFORMATION)
                    cipher.init(Cipher.ENCRYPT_MODE, key)
                    if (aad != null) cipher.updateAAD(aad)
                    val iv = cipher.iv
                    if (iv == null || iv.size != KeyStoreHelpers.GCM_IV_BYTES) {
                        host.settle.reject(callId, "OperationError",
                                           "$name: unexpected GCM IV length ${iv?.size ?: 0}")
                        return@runAsync
                    }
                    val encrypted = cipher.doFinal(plain)
                    val combined = ByteArray(KeyStoreHelpers.GCM_IV_BYTES + encrypted.size)
                    System.arraycopy(iv, 0, combined, 0, KeyStoreHelpers.GCM_IV_BYTES)
                    System.arraycopy(encrypted, 0, combined, KeyStoreHelpers.GCM_IV_BYTES, encrypted.size)
                    host.settle.bytes(callId, combined)
                }
            }
            "decrypt" -> {
                val alias = KeyStoreHelpers.requireAlias(args.getOrNull(0), name)
                val cipherBlob = objects.getOrNull(1) as? NacreBlob
                    ?: throw NacreTypeError("$name: expected a Blob for ciphertext")
                val ivBlob = objects.getOrNull(2) as? NacreBlob
                    ?: throw NacreTypeError("$name: expected a Blob for iv")
                val aadBlob = objects.getOrNull(3)?.let {
                    it as? NacreBlob ?: throw NacreTypeError("$name: expected a Blob for aad")
                }
                val cipherBytes = cipherBlob.data
                val ivBytes = ivBlob.data
                val aad = aadBlob?.data
                runAsync(callId, name) {
                    if (ivBytes.size != KeyStoreHelpers.GCM_IV_BYTES) {
                        host.settle.reject(callId, "RangeError",
                                           "$name: iv must be ${KeyStoreHelpers.GCM_IV_BYTES} bytes, got ${ivBytes.size}")
                        return@runAsync
                    }
                    val ks = keyStore()
                    val key = ks.getKey(alias, null) as? SecretKey
                    if (key == null) {
                        host.settle.reject(callId, "NotFoundError",
                                           "$name: key alias '$alias' was not found")
                        return@runAsync
                    }
                    if (cipherBytes.size < KeyStoreHelpers.GCM_TAG_BYTES) {
                        host.settle.reject(callId, "OperationError",
                                           "$name: ciphertext is shorter than the 128-bit GCM tag")
                        return@runAsync
                    }
                    val cipher = Cipher.getInstance(KeyStoreHelpers.TRANSFORMATION)
                    cipher.init(
                        Cipher.DECRYPT_MODE,
                        key,
                        GCMParameterSpec(KeyStoreHelpers.GCM_TAG_BITS, ivBytes),
                    )
                    if (aad != null) cipher.updateAAD(aad)
                    val plain = cipher.doFinal(cipherBytes)
                    host.settle.bytes(callId, plain)
                }
            }
            else -> return false
        }
        return true
    }

    private fun runAsync(callId: Int, where: String, block: () -> Unit) {
        worker.execute {
            try {
                block()
            } catch (oom: OutOfMemoryError) {
                host.settle.reject(callId, "RangeError", oom.message ?: "Out of memory")
            } catch (t: Throwable) {
                val detail = t.message ?: t.toString()
                val payload = JSONObject().put(
                    "@error",
                    JSONObject()
                        .put("name", "OperationError")
                        .put("message", "$where: $detail")
                        .put("exception", t::class.java.simpleName)
                        .put("detail", detail),
                )
                host.settle.json(callId, payload.toString())
            }
        }
    }
}

package nacre.runtime

import android.app.Application
import org.junit.Assert.assertEquals
import org.junit.Test

class WebViewDomainTest {

    private class FakeApplication : Application() {
        val registered = mutableListOf<ActivityLifecycleCallbacks>()

        override fun registerActivityLifecycleCallbacks(callback: ActivityLifecycleCallbacks) {
            registered += callback
        }

        override fun unregisterActivityLifecycleCallbacks(callback: ActivityLifecycleCallbacks) {
            registered.remove(callback)
        }
    }

    private class NoopSettle : Settle {
        override fun json(callId: Int, json: String) {}
        override fun bytes(callId: Int, data: ByteArray) {}
        override fun obj(callId: Int, value: Any) {}
        override fun reject(callId: Int, name: String, message: String) {}
    }

    private class NoopEmitter : NativeBridge.Emitter {
        override fun plain(target: Any, type: String) {}
        override fun json(target: Any, type: String, json: String, eventClass: String) {}
        override fun obj(target: Any, type: String, payload: Any, eventClass: String) {}
        override fun plainNow(target: Any, type: String) {}
        override fun jsonNow(target: Any, type: String, json: String, eventClass: String, cancelable: Boolean): Boolean = false
    }

    @Test
    fun closeUnregistersActivityLifecycleCallbacksAndIsIdempotent() {
        val app = FakeApplication()
        val domain = WebViewDomain(DomainHost(app, NoopSettle(), NoopEmitter()))

        assertEquals(1, app.registered.size)

        domain.close()
        assertEquals(0, app.registered.size)

        // Calling close() a second time must remain safe and a no-op
        domain.close()
        assertEquals(0, app.registered.size)

        // Creating a second runtime's domain in the same Application leaves only the active one
        val second = WebViewDomain(DomainHost(app, NoopSettle(), NoopEmitter()))
        assertEquals(1, app.registered.size)
        second.close()
        assertEquals(0, app.registered.size)
    }
}

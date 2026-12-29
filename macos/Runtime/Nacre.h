// The public interface of the Nacre runtime.
//
// This is the framework's umbrella header: **whatever appears here is what we promise to the
// outside**. A host app should only see these; the headers in `Bridge/` and in the engine
// (`core/engine/`) are internal (they contain C++, which Swift can't read either).
//
// Adding a new public interface = one #import line here, plus marking that header public in the
// project description. Only with both done is it really exposed.
#import <Foundation/Foundation.h>

#import <Nacre/NacreRuntime.h>
// Native modules: bring in your own native code and let JS call it
#import <Nacre/NacreModule.h>

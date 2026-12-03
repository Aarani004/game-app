/**
 * Copyright 2018 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *     http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// If the loader is already loaded, just stop.
if (!self.define) {
  let registry = {};

  // Used for `eval` and `importScripts` where we can't get script URL by other means.
  // In both cases, it's safe to use a global var because those functions are synchronous.
  let nextDefineUri;

  const singleRequire = (uri, parentUri) => {
    uri = new URL(uri + ".js", parentUri).href;
    return registry[uri] || (
      
        new Promise(resolve => {
          if ("document" in self) {
            const script = document.createElement("script");
            script.src = uri;
            script.onload = resolve;
            document.head.appendChild(script);
          } else {
            nextDefineUri = uri;
            importScripts(uri);
            resolve();
          }
        })
      
      .then(() => {
        let promise = registry[uri];
        if (!promise) {
          throw new Error(`Module ${uri} didn’t register its module`);
        }
        return promise;
      })
    );
  };

  self.define = (depsNames, factory) => {
    const uri = nextDefineUri || ("document" in self ? document.currentScript.src : "") || location.href;
    if (registry[uri]) {
      // Module is already loading or loaded.
      return;
    }
    let exports = {};
    const require = depUri => singleRequire(depUri, uri);
    const specialDeps = {
      module: { uri },
      exports,
      require
    };
    registry[uri] = Promise.all(depsNames.map(
      depName => specialDeps[depName] || require(depName)
    )).then(deps => {
      factory(...deps);
      return exports;
    });
  };
}
define(['./workbox-afac4cd2'], (function (workbox) { 'use strict';

  self.skipWaiting();
  workbox.clientsClaim();
  /**
   * The precacheAndRoute() method efficiently caches and responds to
   * requests for URLs in the manifest.
   * See https://goo.gl/S9QRab
   */
  workbox.precacheAndRoute([{
    "url": "pwa-maskable-512x512.png",
    "revision": "2a604c34ce4905b602df42314ff9b7ca"
  }, {
    "url": "pwa-512x512.png",
    "revision": "20953fb96ea90ac6f50b9ee7633fa024"
  }, {
    "url": "pwa-192x192.png",
    "revision": "da2cf5297b0fd46d9da641bb853749ac"
  }, {
    "url": "prism-rift-ar.html",
    "revision": "ab7013a200e4412aedf93b5f2a8a3bb6"
  }, {
    "url": "index.html",
    "revision": "c8a326243e0fa3be71a986b16fd93ade"
  }, {
    "url": "icon.svg",
    "revision": "def85c9d94b26bd28415140956d74320"
  }, {
    "url": "apple-touch-icon.png",
    "revision": "98d5a9199435278b08ca95c0194264dd"
  }, {
    "url": "assets/workbox-window.prod.es5-Bd17z0YL.js",
    "revision": null
  }, {
    "url": "assets/index-kluZvb2S.js",
    "revision": null
  }, {
    "url": "assets/index-CVf72t1P.css",
    "revision": null
  }, {
    "url": "apple-touch-icon.png",
    "revision": "98d5a9199435278b08ca95c0194264dd"
  }, {
    "url": "icon.svg",
    "revision": "def85c9d94b26bd28415140956d74320"
  }, {
    "url": "pwa-192x192.png",
    "revision": "da2cf5297b0fd46d9da641bb853749ac"
  }, {
    "url": "pwa-512x512.png",
    "revision": "20953fb96ea90ac6f50b9ee7633fa024"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "2a604c34ce4905b602df42314ff9b7ca"
  }, {
    "url": "manifest.webmanifest",
    "revision": "6628c311a586a32a559910d8e15d647f"
  }], {});
  workbox.cleanupOutdatedCaches();
  workbox.registerRoute(new workbox.NavigationRoute(workbox.createHandlerBoundToURL("index.html")));
  workbox.registerRoute(/^https:\/\/fonts\.googleapis\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "google-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');
  workbox.registerRoute(/^https:\/\/fonts\.gstatic\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "gstatic-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');

}));

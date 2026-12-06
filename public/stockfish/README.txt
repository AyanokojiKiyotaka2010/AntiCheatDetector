Stockfish.js WebAssembly engine, version 19.0.1
Build: lite, single-threaded

The engine is based on Stockfish and is distributed under GNU GPL version 3.
The accompanying Copying.txt contains the license text.
Keep the JavaScript and WebAssembly release filenames paired; the JavaScript
loader derives the .wasm URL from its own filename.

Corresponding source code and build scripts:
https://github.com/nmrugg/stockfish.js/tree/v19.0.1

Upstream release:
https://github.com/nmrugg/stockfish.js/releases/tag/v19.0.1

The lite build uses a smaller neural network than the full Stockfish build.
It is intended for optional in-browser game analysis and is not a fair-play
verdict system.

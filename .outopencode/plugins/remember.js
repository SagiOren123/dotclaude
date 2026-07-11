// Entry point for the remember plugin.
//
// opencode auto-loads plugins/*.{ts,js} at startup but does not descend into
// subdirectories, so the implementation lives in remember/lib.js and this flat
// file is what the loader actually finds. Nothing needs to be registered in
// opencode.json - which matters, because setup.sh will not overwrite an
// opencode.json that already exists, so a config entry would never reach anyone
// who already has one.

export { Remember } from "./remember/lib.js"

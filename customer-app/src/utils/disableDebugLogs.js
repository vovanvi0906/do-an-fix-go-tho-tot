// Load before app modules so startup, API and socket debug logs stay silent.
// Warnings and errors remain available for diagnostics.
console.log = () => {};

// What jsdom lacks, for the component tests (ADR-014). Loaded by setup-components.mjs before
// React: react-dom picks the animationend event name once, at load, and without AnimationEvent
// it listens for webkitAnimationEnd instead.
if (!("AnimationEvent" in window)) {
  window.AnimationEvent = class AnimationEvent extends Event {
    constructor(type, init = {}) {
      super(type, init);
      this.animationName = init.animationName ?? "";
      this.elapsedTime = init.elapsedTime ?? 0;
      this.pseudoElement = init.pseudoElement ?? "";
    }
  };
}

/** Makes matchMedia answer true for exactly the queries given (none by default). */
export function matchMedia(...queries) {
  window.matchMedia = query => ({
    matches: queries.includes(query), media: query, onchange: null,
    addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false,
  });
}

matchMedia();
Element.prototype.scrollIntoView = function scrollIntoView() {};

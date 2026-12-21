/**
 * The compiler's own lists, copied from crates/spidder-compiler/src/analyse/names.rs
 * (ELEMENTS and PASSTHROUGH_ATTRS). Update them when the compiler's change.
 */
export const elements = [
  "div", "span", "p", "h1", "h2", "h3", "h4", "h5", "h6", "button", "input", "textarea", "label",
  "a", "ul", "ol", "li", "section", "header", "footer", "nav", "main", "form", "img", "table",
  "thead", "tbody", "tr", "td", "th", "select", "option", "fieldset", "legend", "strong", "em",
  "small", "code", "pre", "hr", "article", "aside", "dialog", "kbd", "svg", "path", "circle",
  "details", "summary", "figure", "figcaption", "blockquote", "address", "dl", "dt", "dd", "br",
  "wbr", "sup", "sub", "mark", "time", "abbr", "cite", "ins", "progress", "meter", "output",
  "optgroup", "tfoot", "caption", "colgroup", "col", "picture", "source", "video", "audio",
  "track", "canvas", "iframe", "g", "rect", "line", "polyline", "polygon", "ellipse", "text",
  "tspan", "title", "defs", "linear_gradient", "radial_gradient", "stop", "clip_path",
];

/** Attribute names accepted as written. Any `aria_*` or `data_*` name is accepted too. */
export const attributes = [
  "placeholder", "type", "value", "href", "src", "alt", "id", "name", "disabled", "checked",
  "rows", "cols", "target", "rel", "for_", "aria_label", "min", "max", "step", "required",
  "selected", "title", "role", "maxlength", "autocomplete", "autofocus", "tabindex", "colspan",
  "rowspan", "scope", "style", "width", "height", "accept", "multiple", "capture", "inputmode",
  "enterkeyhint", "pattern", "minlength", "readonly", "spellcheck", "hidden", "contenteditable",
  "draggable", "lang", "dir", "open", "download", "loading", "decoding", "srcset", "sizes",
  "media", "controls", "autoplay", "muted", "loop", "playsinline", "poster", "preload", "kind",
  "srclang", "label", "default", "allow", "allowfullscreen", "sandbox", "referrerpolicy",
  "datetime", "cite", "start", "reversed", "low", "high", "optimum", "span", "view_box", "d",
  "fill", "stroke", "stroke_width", "stroke_linecap", "stroke_linejoin", "cx", "cy", "r", "x", "y",
  "x1", "y1", "x2", "y2", "rx", "ry", "dx", "dy", "points", "transform", "opacity", "fill_opacity",
  "fill_rule", "clip_rule", "stroke_opacity", "stroke_dasharray", "stroke_dashoffset",
  "stroke_miterlimit", "text_anchor", "dominant_baseline", "font_size", "font_family",
  "font_weight", "offset", "stop_color", "stop_opacity", "gradient_units", "gradient_transform",
  "preserve_aspect_ratio", "path_length", "vector_effect", "clip_path",
];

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
  "tspan", "title", "defs", "linear_gradient", "radial_gradient", "stop", "clip_path", "i", "b",
  "u", "s", "q", "dfn", "var", "samp", "bdi", "bdo", "data", "ruby", "rt", "rp", "del_", "hgroup",
  "search", "menu", "map_", "area", "use", "image", "symbol", "mask", "pattern", "marker",
  "text_path", "foreign_object", "filter_", "fe_gaussian_blur", "fe_offset", "fe_blend",
  "fe_color_matrix", "fe_composite", "fe_drop_shadow", "fe_flood", "fe_merge", "fe_merge_node",
  "fe_morphology", "fe_turbulence", "fe_displacement_map",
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
  "preserve_aspect_ratio", "path_length", "vector_effect", "clip_path", "crossorigin",
  "fetchpriority", "usemap", "coords", "shape", "mask", "mask_units", "mask_content_units",
  "pattern_units", "pattern_content_units", "pattern_transform", "marker_width", "marker_height",
  "marker_units", "ref_x", "ref_y", "orient", "marker_start", "marker_mid", "marker_end",
  "start_offset", "method", "spacing", "side", "filter", "filter_units", "primitive_units", "in_",
  "in2", "result", "std_deviation", "mode", "operator", "values", "flood_color", "flood_opacity",
  "base_frequency", "num_octaves", "seed", "stitch_tiles", "scale", "x_channel_selector",
  "y_channel_selector", "radius", "k1", "k2", "k3", "k4", "color_interpolation_filters",
];

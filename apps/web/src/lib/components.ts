/**
 * The spidder.ui components, as the components page shows them.
 *
 * Props, types and defaults are copied from the components in github.com/spidder-dev/components (as released in
 * spidder-ui 0.8.0, with spidder 0.19.1). Keep them in step with it: the page states them as fact. `since` is the
 * spidder version that added a component or prop; one equal to `site.nextVersion`, while that is ahead of `site.version`,
 * is not on PyPI yet.
 */

export type Prop = {
  name: string;
  type: string;
  /** The default, as Python writes it. Missing means the prop is required. */
  default?: string;
  description: string;
  /** The version that added it, if after 0.3.0. */
  since?: string;
};

export type ComponentDoc = {
  id: string;
  name: string;
  /** Another name developers search for, shown beside the name. */
  alias?: string;
  summary: string;
  /**
   * The component's file name in spidder-dev/components: components/<file>.py, previewed in previews/<file>.py.
   * `pnpm demos` takes that preview, compiles it to public/live/components/<file>.js and copies its source beside it.
   */
  file: string;
  exportName: string;
  props: Prop[];
  notes: string[];
  /** The version that added the whole component, if after 0.3.0. */
  since?: string;
  /** When to use it, for a component whose use isn't obvious from its name: shown before the preview. */
  use?: { intro: string; examples: string[]; after: string[] };
  /** The file in spidder-dev/components that defines it, when it isn't components/<file>.py. */
  source?: string;
  /** Its preview is this site's (apps/web/spidder/components/<file>.py), not one from spidder-dev/components. */
  sitePreview?: boolean;
};

const children: Prop = { name: "children", type: "element or list", default: "None", description: "What goes inside." };

/** Every component's last prop: your classes, merged over its own (see the page's "Making it yours"). */
const className = (where = "its outer element"): Prop => ({
  name: "className",
  type: "str",
  default: '""',
  description: `Your Tailwind classes, put on ${where}. One that sets what the component sets replaces it; the rest are added.`,
  since: "0.4.0",
});

export const componentDocs: Record<string, ComponentDoc> = {
  button: {
    id: "button",
    name: "Button",
    summary: "A button in six variants and three sizes, with an optional icon on either side and a loading state. Pass `type=\"submit\"` to submit the form it is in.",
    file: "button",
    exportName: "ButtonDemo",
    props: [
      { name: "label", type: "str", description: "The text on the button." },
      { name: "on_click", type: "Callable[[], None]", default: "None", description: "Runs when it is clicked." },
      { name: "variant", type: "str", default: '"primary"', description: '`"primary"`, `"secondary"`, `"soft"`, `"ghost"`, `"danger"` or `"beam"`, where light travels round the border: for the one action a page is about. `"soft"` and `"beam"` are new in 0.4.0.' },
      { name: "size", type: "str", default: '"md"', description: '`"sm"`, `"md"` or `"lg"`.' },
      { name: "disabled", type: "bool", default: "False", description: "Greys it out and ignores clicks." },
      { name: "type", type: "str", default: '"button"', description: '`"submit"` submits its form; the page never reloads.' },
      { name: "icon", type: "str", default: '""', description: "An `Icon` name, shown before the label.", since: "0.4.0" },
      { name: "loading", type: "bool", default: "False", description: "Shows a spinner in place of the icon and disables the button. Made for `loading=saving` with `post`.", since: "0.4.0" },
      { name: "end_icon", type: "str", default: '""', description: 'An `Icon` name, shown after the label, such as `"chevron-down"`.', since: "0.4.0" },
      className(),
      { name: "expanded", type: "Optional[bool]", default: "None", description: "For a button that shows and hides something: whether it is showing, as in `expanded=open`. Screen readers say expanded or collapsed. `None` leaves it out.", since: "0.18.1" },
      { name: "popup", type: "str", default: '""', description: 'What it opens: `"menu"`, `"listbox"` or `"dialog"`, so screen readers say so before it is pressed.', since: "0.18.1" },
      { name: "id", type: "str", default: '""', description: "The button's id, for `focus(id)`: after a dialog closes or an edit is cancelled, focus can go back to the button that started it. From spidder-ui 0.8.0.", since: "0.19.1" },
    ],
    notes: [
      "A visible focus ring shows for keyboard users only.",
      "Primary and danger buttons catch a sweep of light on hover. All motion stops when the system asks for reduced motion.",
      "While `loading`, it has `aria-busy=\"true\"`, so screen readers know it is working.",
    ],
  },
  card: {
    id: "card",
    name: "Card",
    summary: "A white panel with an optional title, description and icon, and your content below. One card can be highlighted, with light travelling round its border.",
    file: "card",
    exportName: "CardDemo",
    props: [
      { name: "title", type: "str", default: '""', description: "The heading. Leave it empty for a card without one." },
      children,
      { name: "description", type: "str", default: '""', description: "A line of grey text under the title." },
      { name: "icon", type: "str", default: '""', description: "An `Icon` name, shown in a tinted tile beside the title.", since: "0.4.0" },
      { name: "highlight", type: "bool", default: "False", description: "Sends light round its border and gives it a soft glow, to set one card apart, such as the plan you recommend.", since: "0.4.0" },
      className(),
    ],
    notes: ["The title is an `h3`, so it fits a page whose sections use `h2`.", "Use `highlight` on one card per page at most: it is meant to draw the eye."],
  },
  stack: {
    id: "stack",
    name: "Stack",
    summary: "Lays its children out in a column, or in a row that wraps, with even gaps.",
    file: "stack",
    exportName: "StackDemo",
    props: [
      children,
      { name: "gap", type: "str", default: '"md"', description: '`"sm"`, `"md"` or `"lg"`.' },
      { name: "horizontal", type: "bool", default: "False", description: "A row instead of a column. Items are centred and wrap." },
      { name: "justify", type: "str", default: '"start"', description: '`"start"`, `"center"`, `"end"` or `"between"`. `Stack(horizontal=True, justify="end")` lines up a dialog\'s buttons on the right.', since: "0.4.0" },
      className(),
    ],
    notes: ["It is a plain `div` with flex classes: use it to space other components without writing CSS."],
  },
  tabs: {
    id: "tabs",
    name: "Tabs",
    summary: "A row of tabs, as a segmented control or underlined. It tells you which one was picked. Pass that tab's content as `children` and it shows in a panel tied to its tab.",
    file: "tabs",
    exportName: "TabsDemo",
    props: [
      { name: "tabs", type: "list", description: "The tab names, a list of strings." },
      { name: "selected", type: "str", description: "The name of the tab that is selected." },
      { name: "on_select", type: "Callable[[str], None]", description: "Receives the name of the tab clicked." },
      { name: "variant", type: "str", default: '"pills"', description: '`"pills"`, a segmented control, or `"underline"`.', since: "0.4.0" },
      className("the row of tabs"),
      { name: "children", type: "element or list", default: "None", description: 'The selected tab\'s content, shown under the row: `children=[Profile() if tab == "Profile" else Team()]`. Without it, Tabs is the row alone.', since: "0.18.1" },
    ],
    notes: [
      "The row is one stop for the Tab key, on the selected tab. The arrow keys move to the next or previous tab and select it, wrapping round, and Home and End go to the first and last. From 0.18.1.",
      "The row has `role=\"tablist\"` and each tab `role=\"tab\"` with `aria-selected`. The panel has `role=\"tabpanel\"` and is named by its tab, so a screen reader says which tab it belongs to.",
      "Each tab is a `div` with `role=\"tab\"`, not a `button`, so Home and End move between tabs and don't scroll the page.",
    ],
  },
  dialog: {
    id: "dialog",
    name: "Dialog",
    alias: "modal",
    summary: "A window over the page, to confirm something or ask for a few details. The page behind is dimmed and can't be clicked or tabbed to while it is open.",
    file: "dialog",
    exportName: "DialogDemo",
    since: "0.4.0",
    props: [
      { name: "title", type: "str", description: "The heading, and the name screen readers announce." },
      { name: "on_close", type: "Callable[[], None]", description: "Runs on its close button, on Escape and on a click outside it. Hide it here." },
      children,
      { name: "description", type: "str", default: '""', description: "A line of grey text under the title." },
      { name: "size", type: "str", default: '"md"', description: '`"sm"`, `"md"` or `"lg"`: how wide it can grow.' },
      { name: "icon", type: "str", default: '""', description: "An `Icon` name, shown in a glowing badge beside the title." },
      { name: "tone", type: "str", default: '"default"', description: '`"danger"` makes the icon badge red, for something that can\'t be undone.' },
      className("the panel"),
    ],
    notes: [
      "Show it conditionally and hide it in `on_close`: `Dialog(\"Delete?\", on_close=lambda: set_asking(False), children=...) if asking else None`.",
      "It is the browser's own `dialog`, opened with `showModal()`. Focus moves to its panel, so no focus ring shows until Tab is pressed, and when it closes, by any of the three routes, focus goes back to what opened it.",
      "A click inside it doesn't close it. Each way of closing runs `on_close` once.",
      "Its title names it and its description describes it (`aria-labelledby` and `aria-describedby`), so screen readers read both when it opens.",
    ],
  },
  menu: {
    id: "menu",
    name: "Menu",
    alias: "dropdown menu",
    summary: "A button that opens a list of actions, with icons, keyboard shortcuts and red items for the dangerous ones.",
    file: "menu",
    exportName: "MenuDemo",
    since: "0.4.0",
    props: [
      { name: "label", type: "str", description: "The text on its button." },
      { name: "items", type: "list", description: 'A list of dicts: `{"label": "Edit"}`, plus optional `"icon"` (an `Icon` name), `"shortcut"` (shown on the right as a key) and `"danger": True` (red).' },
      { name: "on_select", type: "Callable[[str], None]", description: "Receives the label of the item picked." },
      { name: "align", type: "str", default: '"start"', description: '`"end"` lines the list up with the button\'s right edge, for a menu at the right of a row.' },
      { name: "variant", type: "str", default: '"secondary"', description: "Its button's variant, as on `Button`." },
      { name: "icon", type: "str", default: '"chevron-down"', description: "The icon after its button's label." },
      className("its button"),
    ],
    notes: [
      "Keyboard first: Enter or Space on its button opens it, Up and Down move (wrapping round), Home and End jump, Enter or Space picks, and Escape or Tab close it. Focus goes back to its button.",
      "The arrow keys and Space don't scroll the page while the menu has them.",
      "Focus stays on the menu while the arrow keys move, and `aria-activedescendant` tells screen readers which item they reached. Its button says it opens a menu, and whether it is open. From 0.18.1.",
      "A shortcut is shown as a key and given as `aria-keyshortcuts`: \"Edit\" is read as \"Edit\", not \"Edit E\".",
      "No submenus, no jumping by typing a letter, and items can't be disabled.",
    ],
  },
  "text-field": {
    id: "text-field",
    name: "TextField",
    alias: "input",
    summary: "A text box with an optional label above, hint or error below, and icon inside. It receives the text on every keystroke.",
    file: "text_field",
    exportName: "TextFieldDemo",
    props: [
      { name: "value", type: "str", description: "The text in the box. Pass your state." },
      { name: "on_input", type: "Callable[[str], None]", description: "Receives the text after every keystroke." },
      { name: "label", type: "str", default: '""', description: "Shown above the box, and read out by screen readers." },
      { name: "placeholder", type: "str", default: '""', description: "Grey text shown while it is empty." },
      { name: "type", type: "str", default: '"text"', description: '`"email"`, `"password"`, `"number"` and other input types.' },
      { name: "hint", type: "str", default: '""', description: "Small grey text below the box." },
      { name: "error", type: "str", default: '""', description: "Turns the box red and shows the message below it, in place of the hint.", since: "0.4.0" },
      { name: "icon", type: "str", default: '""', description: 'An `Icon` name, shown inside the box on the left, such as `"search"`.', since: "0.4.0" },
      { name: "id", type: "str", default: '""', description: "The box's id, for `focus(id)`: a form can move the keyboard to its first field with an error. From spidder-ui 0.6.0.", since: "0.19.0" },
      { name: "autocomplete", type: "str", default: '""', description: 'Tells the browser what the box holds, so it can offer what it knows: `"name"`, `"email"`, `"tel"`, `"username"`, `"current-password"`, `"new-password"`, `"one-time-code"` or `"off"`. From spidder-ui 0.6.0.', since: "0.19.0" },
      { name: "on_blur", type: "Callable[[], None]", default: "None", description: "Runs when the box loses focus, for checking a field once the person has left it rather than at every keystroke. From spidder-ui 0.6.0.", since: "0.19.0" },
      className("the text box"),
    ],
    notes: [
      "With an `error`, the box has `aria-invalid=\"true\"`.",
      "Screen readers read the hint, or the error, after the box's name. Without a `label`, the `placeholder` names the box: give it one or the other. From 0.18.1.",
    ],
  },
  checkbox: {
    id: "checkbox",
    name: "Checkbox",
    summary: "A checkbox with its label, and an optional description. Clicking anywhere on it toggles it.",
    file: "checkbox",
    exportName: "CheckboxDemo",
    props: [
      { name: "checked", type: "bool", description: "Whether it is ticked. Pass your state." },
      { name: "on_change", type: "Callable[[bool], None]", description: "Receives the new value, `True` or `False`." },
      { name: "label", type: "str", description: "The text beside it. Required, so it is never unlabelled." },
      { name: "description", type: "str", default: '""', description: "A line of grey text under the label.", since: "0.4.0" },
      { name: "disabled", type: "bool", default: "False", description: "Locks it as it is: dimmed, and neither mouse nor keyboard can toggle it. From spidder-ui 0.2.0.", since: "0.7.0" },
      className(),
    ],
    notes: ["A real checkbox is underneath, so keyboards and forms treat it as one.", "Screen readers read the description after the label."],
  },
  switch: {
    id: "switch",
    name: "Switch",
    alias: "toggle",
    summary: "An on/off switch with its label beside it, for settings that take effect at once.",
    file: "switch",
    exportName: "SwitchDemo",
    props: [
      { name: "checked", type: "bool", description: "Whether it is on. Pass your state." },
      { name: "on_change", type: "Callable[[bool], None]", description: "Receives the new value." },
      { name: "label", type: "str", default: '""', description: "Shown beside it, and read out by screen readers. Clicking it toggles the switch. Shown since 0.4.0; in 0.3.0 it is only read out." },
      { name: "description", type: "str", default: '""', description: "A line of grey text under the label.", since: "0.4.0" },
      { name: "disabled", type: "bool", default: "False", description: "Locks it as it is: dimmed, and neither a click, the keyboard nor a click on its label toggles it. From spidder-ui 0.4.0, which spidder 0.10.0 installs.", since: "0.10.0" },
      className(),
    ],
    notes: [
      "It is a `button` with `role=\"switch\"` and `aria-checked`, so it works from the keyboard.",
      "Its text is a real `label` for the switch, and screen readers read the description after it.",
    ],
  },
  select: {
    id: "select",
    name: "Select",
    alias: "drop-down",
    summary: "A drop-down list of options, with an optional label.",
    file: "select",
    exportName: "SelectDemo",
    props: [
      { name: "value", type: "str", description: "The option that is picked. Pass your state." },
      { name: "options", type: "list", description: "The choices, a list of strings." },
      { name: "on_change", type: "Callable[[str], None]", description: "Receives the option picked." },
      { name: "label", type: "str", default: '""', description: "Shown above it, and read out by screen readers." },
      className("the drop-down box"),
    ],
    notes: ["It is the browser's own `select`, so it opens the phone's native picker on mobile."],
  },
  badge: {
    id: "badge",
    name: "Badge",
    alias: "tag",
    summary: "A small rounded label, for a status or a count, with an optional status dot.",
    file: "badge",
    exportName: "BadgeDemo",
    props: [
      { name: "label", type: "str", description: "The text." },
      { name: "tone", type: "str", default: '"slate"', description: '`"slate"`, `"green"`, `"amber"`, `"red"`, `"blue"` or `"indigo"`. `"indigo"` is new in 0.4.0.' },
      { name: "dot", type: "bool", default: "False", description: "A coloured dot before the label. A green one gently pulses, for something live.", since: "0.4.0" },
      className(),
    ],
    notes: [],
  },
  icon: {
    id: "icon",
    name: "Icon",
    summary: "One of 37 icons, drawn in the current text colour. Button, TextField and Menu take icon names too.",
    file: "icon",
    exportName: "IconDemo",
    since: "0.4.0",
    props: [
      { name: "name", type: "str", description: "One of the 37 names shown above." },
      { name: "size", type: "str", default: '"md"', description: '`"sm"`, `"md"` or `"lg"`.' },
      className("the `svg`"),
    ],
    notes: [
      "It is an inline `svg` with `aria-hidden`: put the meaning in text beside it, or in a label.",
      "The set is one dict, so an app that uses any icon ships all 37 (about 1 KB gzipped).",
      "`upload`, `file` and `image` are new in 0.8.1, for the file pickers.",
      "`users`, `home`, `folder`, `chart`, `help`, `log-out`, `panel-left`, `trending-up`, `trending-down` and `clock` are new in 0.19.1, from spidder-ui 0.7.0, for app shells and dashboards.",
    ],
  },
  table: {
    id: "table",
    name: "Table",
    alias: "data table",
    summary: "Rows of dicts under labelled columns, with avatar and status-badge columns. Click a header to sort by it, again to reverse, and a third time for the original order.",
    file: "table",
    exportName: "TableDemo",
    since: "0.4.0",
    props: [
      { name: "columns", type: "list", description: 'A list of dicts: `{"key": "age", "label": "Age"}`, plus any of `"align": "right"` for numbers, `"sortable": False`, `"avatar": True` to show a name with its `Avatar`, and `"badge": {"Active": "green", "Away": "amber"}` to show the value as a `Badge` in that tone (others are grey).' },
      { name: "rows", type: "list", description: "A list of dicts, one per row. Each column's `key` picks the value shown." },
      { name: "empty", type: "str", default: '"Nothing here yet"', description: "Shown when there are no rows." },
      { name: "striped", type: "bool", default: "False", description: "Shades every other row." },
      { name: "cell", type: "Callable[[dict, str], Element]", default: "None", description: 'Your own elements in cells: a lambda given the row and the column\'s key, which returns elements for that cell, or `None` for the table\'s own. `cell=lambda row, key: Button("Remove", ...) if key == "actions" else None`. The lambda can use your state. From spidder-ui 0.2.0; see [Props that build elements](/docs/builders).', since: "0.7.0" },
      className(),
      { name: "label", type: "str", default: '""', description: 'Names the table for screen readers, such as `label="Team"`.', since: "0.18.1" },
      { name: "page_size", type: "int", default: "0", description: "Shows that many rows at a time, with a `Pagination` under them. `0` shows them all.", since: "0.18.1" },
    ],
    notes: [
      "It sorts as Python's `sorted` does: numbers as numbers, and rows with equal values keep their order, reversed too. In the demo, Ada and Linus are both 36 and never swap.",
      "Sorting moves the rows' elements; it doesn't rebuild them. The sorted column has `aria-sort`.",
      "A bar marks the row under the pointer.",
      "Without `cell`, a cell shows `str(value)`, or its `Avatar` or `Badge`. A column only your `cell` lambda fills, such as `{\"key\": \"actions\", \"label\": \"\", \"sortable\": False}`, needs no value in the rows if it isn't sortable.",
      "`TableCell(column, row)` is what the table shows in a cell when `cell` gives `None`: text, an `Avatar` or a `Badge`, as the column says. Put it in your lambda to show the table's own cell beside a button of yours: `div(TableCell(STATUS, row), Button(...))`.",
      "When a row's data changes, what your lambda built is updated in place; it is rebuilt only when the lambda's choice for that cell changes.",
      "With `page_size`, the footer says which rows show, such as \"6–10 of 42\", beside a `Pagination`. Sorting goes back to the first page.",
      "A header with no label, such as the actions column's, is still named for screen readers, by its key.",
      "A Table app ships `Pagination` too, about 2 KB gzipped, whether it sets `page_size` or not.",
      "There is no selection yet. A column mixing numbers and text can't be sorted, as in Python.",
    ],
  },
  avatar: {
    id: "avatar",
    name: "Avatar",
    summary: "A person's initials in a coloured circle. The colour comes from the name, so the same person always gets the same one.",
    file: "avatar",
    exportName: "AvatarDemo",
    since: "0.4.0",
    props: [
      { name: "name", type: "str", description: "The person's name. The first letters of its first two words are shown." },
      { name: "size", type: "str", default: '"md"', description: '`"sm"`, `"md"` or `"lg"`.' },
      className(),
    ],
    notes: ["It has `role=\"img\"` with the full name as its label, and shows the name on hover.", "A `Table` column with `\"avatar\": True` puts one beside each name."],
  },
  "file-picker": {
    id: "file-picker",
    name: "FilePicker",
    alias: "file upload, dropzone",
    summary: "Pick one file, by clicking or by dropping it on the picker. Once picked, it shows as a card with its picture, name and size, and buttons to replace or remove it. The preview below has both pickers and `FileThumbnail`; Upload pretends to send.",
    file: "file_picker",
    exportName: "FilePickerDemo",
    since: "0.8.1",
    props: [
      { name: "file", type: "Optional[dict]", description: "The picked file, or `None`: a dict of `\"name\"`, `\"size\"` and `\"type\"`, as a file input or `on_drop` gives it." },
      { name: "on_change", type: "Callable[[Optional[dict]], None]", description: "Receives the new file, or `None` when it is removed. A setter works: `set_photo`." },
      { name: "label", type: "str", default: '""', description: "The label above the picker." },
      { name: "accept", type: "str", default: '""', description: 'The types it takes, as for an input: `".pdf"`, `"image/*"`, `".png,.jpg"`. Checked for dropped files too.' },
      { name: "hint", type: "str", default: '""', description: 'The line under the prompt, such as `"PNG or JPG, up to 5 MB"`.' },
      { name: "max_size", type: "int", default: "0", description: "The largest file in bytes: `5_000_000` is 5 MB. `0` means no limit." },
      { name: "uploading", type: "bool", default: "False", description: "Shows the upload bar and locks the picker: pass `post`'s second name." },
      { name: "progress", type: "float", default: "0", description: "From 0 to 100, for the bar: `post`'s fifth name." },
      { name: "error", type: "str", default: '""', description: "Shows the picker in red, with the message under it: `error or \"\"` from `post`." },
      { name: "disabled", type: "bool", default: "False", description: "Locks it." },
      className(),
    ],
    notes: [
      "A file of the wrong type or size is turned away with a message that names it, such as \"report.docx can't be used: it isn't an accepted type.\" The file already picked stays.",
      "An image shows itself, through `preview()`. Any other file shows a page with its extension on it, such as PDF.",
      "Send the file with `post`: `upload({\"photo\": file})` sends a form, or `upload(file)` the file on its own. See [Files and uploads](/docs/uploads).",
      "The drop area lights up while a file is held over it, without flickering as the drag crosses the text inside, and a file dropped beside it doesn't replace the page.",
      "It is a real file input underneath, so it works from the keyboard, with a focus ring, and screen readers announce it by its label. Picking the file just removed picks it again.",
    ],
  },
  "multi-file-picker": {
    id: "multi-file-picker",
    name: "MultiFilePicker",
    alias: "multiple file upload",
    summary: "Pick several files, by clicking or by dropping them, a few at a time. Each shows with its picture, name and size and a button to remove it, as rows or as a grid of tiles; a header counts them and clears them all.",
    file: "file_picker",
    exportName: "FilePickerDemo",
    since: "0.8.1",
    props: [
      { name: "files", type: "list", description: "The files picked so far, each a dict of `\"name\"`, `\"size\"` and `\"type\"`. Start with `state([])`." },
      { name: "on_change", type: "Callable[[list], None]", description: "Receives the new list: with files added, one removed, or none after Clear." },
      { name: "label", type: "str", default: '""', description: "The label above the picker." },
      { name: "accept", type: "str", default: '""', description: 'The types it takes, as for an input: `".pdf"`, `"image/*"`. Checked for dropped files too.' },
      { name: "hint", type: "str", default: '""', description: "The line under the prompt." },
      { name: "max_size", type: "int", default: "0", description: "The largest each file can be, in bytes. `0` means no limit." },
      { name: "max_files", type: "int", default: "0", description: "How many files there can be. `0` means no limit. When it is full, the drop area says so." },
      { name: "view", type: "str", default: '"list"', description: '`"list"`, rows with a thumbnail, or `"grid"`, square tiles: for photos.' },
      { name: "uploading", type: "bool", default: "False", description: "Shows the upload bar under the files and locks them: `post`'s second name." },
      { name: "progress", type: "float", default: "0", description: "From 0 to 100: `post`'s fifth name." },
      { name: "error", type: "str", default: '""', description: "Shows the picker in red, with the message under it." },
      { name: "disabled", type: "bool", default: "False", description: "Locks it." },
      className(),
    ],
    notes: [
      "New files are added to the list, not put in its place. A file already in it, with the same name and size, isn't added twice.",
      "Files that break `accept` or `max_size` are left out, and the rest are added. A message says which and why: \"notes.txt wasn't added: it isn't an accepted type.\", or for several, how many. Past `max_files` it says \"You can add up to 5 files.\"",
      "The header shows how many files there are and their total size, such as \"3 files · 4.2 MB\". Sizes count in thousands, as `max_size` is written.",
      "Send them with `post`: `upload({\"photos\": files})` sends a form with a `photos` field per file. See [Files and uploads](/docs/uploads).",
      "While uploading, the remove buttons and Clear are hidden or disabled, so the list can't change under an upload.",
    ],
  },
  "file-thumbnail": {
    id: "file-thumbnail",
    name: "FileThumbnail",
    summary: "A picked file's picture: the image itself, or a page with the file's extension on it. The pickers use it; use it to show picked files anywhere else, such as beside a message being written.",
    file: "file_thumbnail",
    exportName: "FileThumbnailDemo",
    since: "0.8.1",
    source: "file_picker",
    sitePreview: true,
    use: {
      intro:
        "When you build your own screen for picked files and want each file shown as a small square, the way a chat app shows attachments above the text box before you press send: a photo as the photo, a PDF as a page marked PDF. Without it, that square is about fifteen lines: check whether the file is an image, call `preview()`, fit the picture, or draw a page with the extension. `FileThumbnail(file)` is those lines, and only those: it draws the square, and nothing else. Names, sizes, buttons and anything else beside it are yours. For example:",
      examples: [
        "A message, comment or support-ticket box with attachments, as in the preview below.",
        "A step to check before sending: \"You're about to send these 3 files\", with each one shown.",
        "The picked file shown where it will go, such as a new product's photo in a preview of the product's card, beside the form.",
      ],
      after: [
        "With `FilePicker` or `MultiFilePicker` you don't need it: they already show each file with it.",
        "It shows only files picked on this page. An image already on your server can't be shown with it, as `preview()` takes only a picked file: use `img(src=...)` for those.",
      ],
    },
    props: [
      { name: "file", type: "dict", description: "A picked file, from a file input, `on_drop` or a picker." },
      { name: "size", type: "str", default: '"md"', description: '`"md"`, a 44px square for a row, or `"fill"`, the whole of its box, for a tile.' },
      className("the box"),
    ],
    notes: [
      "It is always one element, so it can be a list row of its own: `[FileThumbnail(f, key=f[\"name\"]) for f in files]`. Give each a `key`.",
      "Images are shown with `preview()`, which frees the picture's memory when the file changes or the thumbnail leaves the page.",
      "A hairline edge is drawn over the picture, so a white image keeps its shape on a white page.",
    ],
  },
  progress: {
    id: "progress",
    name: "Progress",
    alias: "progress bar",
    summary: "A progress bar, with an optional label and the percentage above it.",
    file: "progress",
    exportName: "ProgressDemo",
    since: "0.4.0",
    props: [
      { name: "value", type: "float", description: "From 0 to 100. Values outside are clamped." },
      { name: "label", type: "str", default: '""', description: "Shown above the bar with the percentage, and read out by screen readers." },
      { name: "tone", type: "str", default: '"accent"', description: '`"accent"` or `"green"`, for done.' },
      className(),
    ],
    notes: ["It has `role=\"progressbar\"` with `aria-valuenow`, so screen readers announce the value.", "The bar slides to a new value, and a light shimmers across it."],
  },
  skeleton: {
    id: "skeleton",
    name: "Skeleton",
    alias: "placeholder",
    summary: "A shimmering placeholder in the shape of content that is still loading.",
    file: "skeleton",
    exportName: "SkeletonDemo",
    since: "0.4.0",
    props: [
      { name: "width", type: "str", default: '"100%"', description: 'Any CSS width: `"60%"` for a line of text, `"2.5rem"` for an avatar.' },
      { name: "height", type: "str", default: '"1rem"', description: "Any CSS height." },
      { name: "round", type: "bool", default: "False", description: "A circle or pill instead of a rounded rectangle." },
      className(),
    ],
    notes: ["It is hidden from screen readers: announce the loading with a `Spinner` or in the page."],
  },
  alert: {
    id: "alert",
    name: "Alert",
    summary: "A coloured message box with an icon, a bold title and your content below.",
    file: "alert",
    exportName: "AlertDemo",
    props: [
      { name: "title", type: "str", description: "The bold first line." },
      children,
      { name: "tone", type: "str", default: '"info"', description: '`"info"`, `"success"`, `"warning"` or `"error"`. Each has its own icon.' },
      className(),
    ],
    notes: [
      "An error or a warning has `role=\"alert\"`: a screen reader reads it out as soon as it appears, interrupting. An info or success message has `role=\"status\"` and waits its turn. Before 0.18.1, all four interrupted.",
    ],
  },
  spinner: {
    id: "spinner",
    name: "Spinner",
    alias: "loader",
    summary: "A loading indicator with a label: a spinning ring, or three dots bouncing in a wave.",
    file: "spinner",
    exportName: "SpinnerDemo",
    props: [
      { name: "label", type: "str", default: '"Loading"', description: 'Shown beside it, and announced by screen readers. From 0.4.0, `""` shows the spinner alone, still announced as "Loading".' },
      { name: "size", type: "str", default: '"md"', description: '`"sm"`, `"md"` or `"lg"`.', since: "0.4.0" },
      { name: "variant", type: "str", default: '"ring"', description: '`"ring"`, a spinning arc, or `"dots"`, three dots bouncing in a wave.', since: "0.4.0" },
      className(),
    ],
    notes: [
      "It has `role=\"status\"`. `AsyncView` shows the dots for you while a `fetch` is loading.",
      "With reduced motion, the ring turns slowly and the dots pulse gently instead.",
    ],
  },
  toast: {
    id: "toast",
    name: "Toast",
    alias: "notification",
    summary: "A dark glass message in the corner of the screen that closes itself after a few seconds, with a thin bar showing the time left, or when its × is clicked.",
    file: "toast",
    exportName: "ToastDemo",
    props: [
      { name: "message", type: "str", description: "The text." },
      { name: "on_close", type: "Callable[[], None]", description: "Runs when it closes, by its timer or its ×. Hide it here." },
      { name: "seconds", type: "float", default: "5", description: "How long it stays, counting only while the pointer isn't over it and focus isn't in it. The default was 3 before 0.18.1." },
      { name: "tone", type: "str", default: '"info"', description: '`"info"`, `"success"` or `"error"`.' },
      { name: "title", type: "str", default: '""', description: "A bold line above the message.", since: "0.4.0" },
      className("the toast"),
    ],
    notes: [
      "Show it conditionally and hide it in `on_close`: `Toast(\"Saved\", on_close=lambda: set_saved(False)) if saved else None`.",
      "The time stops while the pointer is over it or focus is inside it, and carries on from where it was when both leave, so nobody loses it while reading it or reaching for its button. Escape closes it when focus is in it. From 0.18.1.",
      "Its timer belongs to the toast: close it early and the timer stops with it.",
    ],
  },
  textarea: {
    id: "textarea",
    name: "Textarea",
    alias: "multi-line input",
    summary: "A box for longer text, such as a bio, a comment or a message, with a label, a hint or error, an optional character count, and a box that can grow with its text.",
    file: "textarea",
    exportName: "TextareaDemo",
    since: "0.18.1",
    props: [
      { name: "value", type: "str", description: "The text in the box. Pass your state." },
      { name: "on_input", type: "Callable[[str], None]", description: "Receives the text after every keystroke." },
      { name: "label", type: "str", default: '""', description: "Shown above the box, and read out by screen readers." },
      { name: "placeholder", type: "str", default: '""', description: "Grey text shown while it is empty. Names the box when there is no label." },
      { name: "hint", type: "str", default: '""', description: "Small grey text below the box." },
      { name: "error", type: "str", default: '""', description: "Turns the box red and shows the message below it, in place of the hint." },
      { name: "rows", type: "int", default: "4", description: "How many lines tall it starts." },
      { name: "max_length", type: "int", default: "0", description: "Stops the text at that many characters and counts them under the box: amber near the limit, red at it. `0` means no limit." },
      { name: "autogrow", type: "bool", default: "False", description: "Grows with its text, up to 18rem, where the browser can. Otherwise it can be resized by dragging its corner." },
      { name: "variant", type: "str", default: '"outline"', description: '`"outline"`, a white box with an edge, or `"filled"`, a soft grey box that turns white while you type.' },
      { name: "disabled", type: "bool", default: "False", description: "Greys it out and locks it." },
      className("the text box"),
    ],
    notes: [
      "Screen readers read the hint or the error, and the count, after the box's name.",
      "`autogrow` uses CSS `field-sizing`, so in a browser without it, the box keeps its `rows` and scrolls.",
    ],
  },
  "radio-group": {
    id: "radio-group",
    name: "RadioGroup",
    alias: "radio buttons",
    summary: "Pick one of a few choices, shown at once: as a list of round buttons, or as tiles, each with an optional description.",
    file: "radio_group",
    exportName: "RadioGroupDemo",
    since: "0.18.1",
    props: [
      { name: "options", type: "list", description: 'The choices: strings, or dicts with a `"value"`, a `"label"`, and optionally a `"description"` and `"disabled": True`.' },
      { name: "value", type: "str", description: "The value of the choice that is picked. Pass your state." },
      { name: "on_change", type: "Callable[[str], None]", description: "Receives the value of the choice picked." },
      { name: "label", type: "str", default: '""', description: "Shown above the choices, and names the group for screen readers." },
      { name: "variant", type: "str", default: '"list"', description: '`"list"`, round buttons one under another, or `"cards"`, each choice a tile with the picked one outlined.' },
      { name: "columns", type: "int", default: "1", description: 'Tiles to a row, for `"cards"`.' },
      { name: "disabled", type: "bool", default: "False", description: "Locks the whole group." },
      className("the group"),
    ],
    notes: [
      "These are real radio buttons in a `fieldset`, so Tab enters and leaves the group in one step, and the arrow keys move between the choices.",
      "Screen readers read each choice's description after its label.",
    ],
  },
  slider: {
    id: "slider",
    name: "Slider",
    alias: "range",
    summary: "Pick a number in a range by dragging or with the arrow keys, with its label and value above the bar.",
    file: "slider",
    exportName: "SliderDemo",
    since: "0.18.1",
    props: [
      { name: "value", type: "float", description: "The number. Pass your state." },
      { name: "on_input", type: "Callable[[float], None]", description: "Receives the number as it moves." },
      { name: "label", type: "str", default: '""', description: "Shown above the bar, and read out by screen readers." },
      { name: "min", type: "float", default: "0", description: "The lowest value." },
      { name: "max", type: "float", default: "100", description: "The highest value." },
      { name: "step", type: "float", default: "1", description: "How far one arrow key press moves it." },
      { name: "suffix", type: "str", default: '""', description: 'Shown after the value, such as `"%"`, and read with it.' },
      { name: "variant", type: "str", default: '"default"', description: '`"default"`, a thin bar with a round handle, or `"thick"`, a tall bar the fill runs through, with the handle inside it.' },
      { name: "disabled", type: "bool", default: "False", description: "Greys it out and locks it." },
      className(),
    ],
    notes: [
      "It is a real range input, so keyboards, touch and forms treat it as one: the arrows move it a `step`, Page Up and Page Down further, Home and End to the ends.",
      "Screen readers read the value with its `suffix`, such as \"40%\".",
    ],
  },
  tooltip: {
    id: "tooltip",
    name: "Tooltip",
    summary: "A short label beside a control, shown while the pointer is over it, after a moment's pause, or at once when the keyboard reaches it. It can show a keyboard shortcut.",
    file: "tooltip",
    exportName: "TooltipDemo",
    since: "0.18.1",
    props: [
      { name: "text", type: "str", description: "What it says." },
      children,
      { name: "side", type: "str", default: '"top"', description: '`"top"`, `"bottom"`, `"left"` or `"right"`.' },
      { name: "shortcut", type: "str", default: '""', description: 'A key shown after the text, such as `"⌘C"`.' },
      { name: "variant", type: "str", default: '"dark"', description: '`"dark"` or `"light"`.' },
      className("the tooltip"),
    ],
    notes: [
      "It stays while the pointer moves onto it, and Escape hides it.",
      'Screen readers don\'t read it: it is for people who see the screen. Give the control its own name with the same words, as in `button(aria_label="Copy", ...)`.',
      "Hidden, it takes no space, so a tooltip near the edge of the screen never makes the page scroll sideways.",
    ],
  },
  accordion: {
    id: "accordion",
    name: "Accordion",
    alias: "collapsible sections",
    summary: "Sections, such as questions and answers, each opened by its title: one at a time, or several.",
    file: "accordion",
    exportName: "AccordionDemo",
    since: "0.18.1",
    props: [
      { name: "items", type: "list", description: 'A list of dicts with a `"title"` and `"content"`: text, where a blank line starts a new paragraph.' },
      { name: "multiple", type: "bool", default: "False", description: "Lets several sections be open at once. Otherwise opening one closes the last." },
      { name: "default_open", type: "list", default: "[]", description: "The titles open at first." },
      { name: "level", type: "int", default: "3", description: "The heading level of the titles: 3 is `h3`." },
      { name: "variant", type: "str", default: '"lines"', description: '`"lines"`, titles between thin rules, or `"cards"`, each section its own card.' },
      className(),
    ],
    notes: [
      "Each title is a button inside a heading, so screen readers list the titles among the page's headings and say whether each section is expanded or collapsed.",
      "A closed section's content is out of reach of Tab.",
    ],
  },
  pagination: {
    id: "pagination",
    name: "Pagination",
    alias: "pager",
    summary: "Move between the pages of a long list: numbered pages with Previous and Next, or Previous and Next either side of \"Page 3 of 10\". `Table(page_size=)` uses it.",
    file: "pagination",
    exportName: "PaginationDemo",
    since: "0.18.1",
    props: [
      { name: "page", type: "int", description: "The page showing, counting from 1. Pass your state." },
      { name: "pages", type: "int", description: "How many pages there are." },
      { name: "on_change", type: "Callable[[int], None]", description: "Receives the page picked." },
      { name: "variant", type: "str", default: '"numbers"', description: '`"numbers"`, the first and last pages, the pages either side of this one and … for the rest, or `"simple"`, Previous and Next either side of "Page 3 of 10".' },
      { name: "siblings", type: "int", default: "1", description: "How many pages to show either side of this one." },
      { name: "label", type: "str", default: '"Pages"', description: "Names it for screen readers." },
      className(),
    ],
    notes: [
      "On a phone the numbers give way to \"Page 3 of 10\", so the row fits.",
      "It is a `nav` named by `label`, and the page showing is marked as the current one. Previous and Next stay in reach of Tab at the ends, saying they are unavailable, so the keyboard focus is never lost.",
    ],
  },
  combobox: {
    id: "combobox",
    name: "Combobox",
    alias: "autocomplete",
    summary: "Pick one of many options by typing part of it: in a text box whose matches open under it, or from a button that opens a search box.",
    file: "combobox",
    exportName: "ComboboxDemo",
    since: "0.18.1",
    props: [
      { name: "options", type: "list", description: "The choices, a list of strings." },
      { name: "value", type: "str", description: "The option picked. Pass your state." },
      { name: "on_change", type: "Callable[[str], None]", description: "Receives the option picked." },
      { name: "label", type: "str", default: '""', description: "Shown above it, and read out by screen readers." },
      { name: "placeholder", type: "str", default: '"Search…"', description: "Grey text in the search box while it is empty." },
      { name: "empty", type: "str", default: '"No results"', description: "Shown when nothing matches." },
      { name: "variant", type: "str", default: '"field"', description: '`"field"`, a text box, or `"button"`, a button showing the choice that opens a search box: for forms where the choice matters more than typing.' },
      className(),
    ],
    notes: [
      "The arrow keys move through the matches, Enter picks, and Escape or Tab closes, putting back the choice there was.",
      "Screen readers hear a combo box, the option the arrow keys reach, and \"No results\" when nothing matches.",
    ],
  },
  "date-picker": {
    id: "date-picker",
    name: "DatePicker",
    alias: "calendar",
    summary: "Pick a day from a calendar: from a button that opens it, or with the calendar always showing. Days outside `min` and `max` can't be picked.",
    file: "date_picker",
    exportName: "DatePickerDemo",
    since: "0.18.1",
    props: [
      { name: "value", type: "str", description: 'The day picked, as an ISO string such as `"2026-12-20"`, or `""` for none. Pass your state.' },
      { name: "on_change", type: "Callable[[str], None]", description: "Receives the day picked, as an ISO string." },
      { name: "label", type: "str", default: '""', description: "Shown above it, and read out by screen readers." },
      { name: "placeholder", type: "str", default: '"Pick a date"', description: "Shown on its button while no day is picked." },
      { name: "min", type: "str", default: '""', description: "The first day that can be picked, as an ISO string." },
      { name: "max", type: "str", default: '""', description: "The last day that can be picked, as an ISO string." },
      { name: "monday_first", type: "bool", default: "False", description: "Starts the weeks on Monday instead of Sunday." },
      { name: "variant", type: "str", default: '"popover"', description: '`"popover"`, a button showing the day that opens the calendar under it, or `"inline"`, the calendar itself in a card.' },
      className(),
    ],
    notes: [
      "The arrow keys move a day or a week, Home and End to the ends of the week, and Page Up and Page Down a month. Enter or Space picks, and Escape closes.",
      "Screen readers hear the whole date of each day, which one is picked, and the month as it changes.",
      "With the parts of Python's `datetime` it uses, it adds about 11.5 KB to an app's release build, gzipped. Only an app that uses it pays.",
    ],
  },
  drawer: {
    id: "drawer",
    name: "Drawer",
    alias: "sheet, side panel",
    summary: "A panel that slides in from the edge of the screen over the page, for settings, a form or the details of something picked. `DrawerFooter` keeps its actions at the bottom.",
    file: "drawer",
    exportName: "DrawerDemo",
    since: "0.18.1",
    props: [
      { name: "title", type: "str", description: "The heading, and the name screen readers announce." },
      { name: "on_close", type: "Callable[[], None]", description: "Runs on its close button, on Escape and on a click outside it. Hide it here." },
      children,
      { name: "description", type: "str", default: '""', description: "A line of grey text under the title, read out when it opens." },
      { name: "side", type: "str", default: '"right"', description: '`"right"`, `"left"` or `"bottom"`, a sheet with a handle on top.' },
      { name: "size", type: "str", default: '"md"', description: '`"sm"`, `"md"` or `"lg"`: the width of a side panel, or of a floating sheet.' },
      { name: "variant", type: "str", default: '"attached"', description: '`"attached"`, flush with the edge, or `"floating"`, held off the edges with round corners.' },
      className("the panel"),
    ],
    notes: [
      "Show it conditionally and hide it in `on_close`: `Drawer(\"Edit profile\", on_close=lambda: set_editing(False), children=[...]) if editing else None`.",
      "End `children` with `DrawerFooter(children=[...])` for its actions, such as Cancel and Save: it stays at the bottom while the rest scrolls. It takes `className` too.",
      "Like `Dialog`, it is the browser's own modal `dialog`: focus stays inside while it is open, the page behind can't be clicked or tabbed to, and focus goes back where it was when it closes.",
    ],
  },
  "async-view": {
    id: "async-view",
    name: "AsyncView",
    summary: "What to show while data loads: bouncing dots while loading, an Alert on error (with a Try again button if you want one), and your content once it has arrived.",
    file: "async_view",
    exportName: "AsyncViewDemo",
    props: [
      { name: "loading", type: "bool", description: "The `loading` value from `fetch`." },
      { name: "error", type: "Optional[str]", default: "None", description: "The `error` value from `fetch`." },
      { name: "children", type: "element or list", default: "None", description: "Shown once the data is here." },
      { name: "label", type: "str", default: '"Loading"', description: "The Spinner's label." },
      { name: "on_retry", type: "Callable[[], None]", default: "None", description: "Adds a Try again button to the error. Pass `fetch`'s `reload`.", since: "0.4.0" },
      className("the element around what it shows"),
    ],
    notes: ["Made for the values `fetch` gives: `data, loading, error, reload = fetch(url)`, then `AsyncView(loading, error, on_retry=reload, children=...)`."],
  },
};

/** The page's sidebar: an introduction, then the components in groups. */
export const componentsToc = [
  {
    group: "Introduction",
    items: [
      { id: "overview", label: "Overview" },
      { id: "usage", label: "Using a component" },
      { id: "customise", label: "Making it yours" },
    ],
  },
  { group: "Actions", items: [{ id: "button", label: "Button" }, { id: "menu", label: "Menu" }] },
  {
    group: "Layout",
    items: [
      { id: "card", label: "Card" },
      { id: "stack", label: "Stack" },
      { id: "tabs", label: "Tabs" },
      { id: "accordion", label: "Accordion" },
      { id: "dialog", label: "Dialog" },
      { id: "drawer", label: "Drawer" },
    ],
  },
  {
    group: "Forms",
    items: [
      { id: "text-field", label: "TextField" },
      { id: "textarea", label: "Textarea" },
      { id: "checkbox", label: "Checkbox" },
      { id: "radio-group", label: "RadioGroup" },
      { id: "switch", label: "Switch" },
      { id: "select", label: "Select" },
      { id: "combobox", label: "Combobox" },
      { id: "slider", label: "Slider" },
      { id: "date-picker", label: "DatePicker" },
    ],
  },
  {
    group: "Files",
    items: [
      { id: "file-picker", label: "FilePicker" },
      { id: "multi-file-picker", label: "MultiFilePicker" },
      { id: "file-thumbnail", label: "FileThumbnail" },
    ],
  },
  {
    group: "Display",
    items: [
      { id: "table", label: "Table" },
      { id: "pagination", label: "Pagination" },
      { id: "badge", label: "Badge" },
      { id: "avatar", label: "Avatar" },
      { id: "icon", label: "Icon" },
      { id: "alert", label: "Alert" },
      { id: "tooltip", label: "Tooltip" },
    ],
  },
  {
    group: "Feedback",
    items: [
      { id: "spinner", label: "Spinner" },
      { id: "progress", label: "Progress" },
      { id: "skeleton", label: "Skeleton" },
      { id: "toast", label: "Toast" },
      { id: "async-view", label: "AsyncView" },
    ],
  },
] as const;

/** Where a page of the components section is: the overview is /components, the rest /components/<id>. */
export function componentsHref(id: string): string {
  return id === "overview" ? "/components" : `/components/${id}`;
}

/** The components as pages, for the sidebar and Previous and Next. */
export const componentsPagedToc = componentsToc.map((g) => ({
  group: g.group,
  items: g.items.map((item) => ({ href: componentsHref(item.id), label: item.label })),
}));

/** An old link to a part of the single page, /components#dialog, and its page now. */
export const componentsAnchors: Record<string, string> = Object.fromEntries(
  componentsToc.flatMap((g) => g.items.map((item) => [item.id, componentsHref(item.id)])),
);

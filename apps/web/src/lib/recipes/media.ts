/** The written-up recipes of "Images, video and audio", by id: what each adds to its line in src/lib/cookbook.ts. */
import type { RecipeReady } from "@/lib/cookbook";

export const media: Record<string, RecipeReady> = {
  "video-player": {
    exportName: "VideoPlayer",
    intro:
      "A video with controls of your own instead of the browser's, laid over the picture as modern players lay them: play and pause, skip 5 seconds, a seek bar split into chapters, the time and the chapter playing, mute, volume and speed. The controls fade while it plays and come back for the pointer or the keyboard. **Chapters** opens a list over the video that jumps to one, marks the one playing and shows how much of each has played. Nothing here calls a method on the video. State says what it should do, through `paused=`, `current_time=`, `volume=`, `muted=` and `playback_rate=`, and its events say what it did: `on_timeupdate` gives the time, `on_loadedmetadata` the length, `on_error` what went wrong. With the video focused, Space or K plays and pauses, the arrow keys skip 5 seconds and M mutes. The video, its captions and its poster come from the site's repository, so app.py runs on its own; in your own app, put them in `public/` and write `src=\"/talk.mp4\"`.",
    uses: [
      { label: "Playback from state", href: "/docs/media#playback" },
      { label: "Events that give values", href: "/docs/media#events" },
      { label: "Video and audio", href: "/docs/media#video-and-audio" },
      { label: "Testing media", href: "/docs/testing#media" },
      { label: "Images, video and audio (Learn)", href: "/docs/learn/media" },
      { label: "focus() and unique_id()", href: "/docs/learn/accessibility" },
    ],
    frameHeight: 560,
    keyLines: [
      {
        title: "State says what the video does",
        from: "# What we want the video to do",
        to: "problem, set_problem = state(\"\")",
        text: "Five states are what the person asked for: playing or not, where, how loud, muted, how fast. Two more are what only the video knows: how long it is, and what went wrong. The first five are passed to the video as props, so a button only sets state and the video follows. Changing `at` seeks; changing `playing` plays or pauses.",
      },
      {
        title: "Events keep state in step",
        from: "paused=not playing,",
        to: "on_error=set_problem,",
        text: "A video also plays and pauses by itself: it reaches the end, or a phone pauses it for a call. `on_play` and `on_pause` keep `playing` true to it, and `on_timeupdate` keeps `at` true to where it is, several times a second. Because `at` follows the video, the seek bar, the time and the chapter list follow it too. A setter can be the handler itself: `on_timeupdate=set_at` stores the time it is given.",
      },
      {
        title: "Keys on the video",
        from: "def key(name: str):",
        to: "set_muted(not muted)",
        text: "`on_keydown` on the video gives the key pressed. Skipping goes through `go_to`, which keeps the time between 0 and the length, so pressing the right arrow 3 seconds from the end stops at the end rather than past it. `tabindex=0` makes the video focusable, so the keys reach it.",
      },
      {
        title: "The chapter playing",
        from: "now = chapter_at(at)",
        to: "now = chapter_at(at)",
        text: "The chapter playing isn't state: it is worked out from `at` on every change. `chapter_at` finds the last chapter that has started. It is named beside the time and in what the seek bar says to screen readers, and the chapters list marks it with `aria-current`.",
      },
      {
        title: "A seek bar in chapters",
        from: "# The seek bar: a segment per chapter",
        to: "className=\"group/bar pointer-events-auto relative flex h-5 items-center rounded has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-white\",",
        text: "Each chapter is a segment as wide as the chapter is long (`flex: <seconds> 1 0%`), filled in red as far as it has played. The segments are only a picture: an ordinary range input lies on top, invisible, so dragging, clicking and the arrow keys all seek, and a screen reader hears \"0:11 of 0:20, Another step\". `has-[input:focus-visible]` draws the focus ring around the whole bar.",
      },
      {
        title: "The chapters list",
        from: "def close_list():",
        to: "set_playing(not playing)",
        text: "The list is open while `listing` is `True`, and the Chapters button says so with `aria-expanded`. Picking a chapter closes it. Escape closes it too and puts the focus back on Chapters with `focus()`, so a keyboard user carries on where they were. A click on the video closes it without playing, as players do.",
      },
    ],
    variations: [
      {
        title: "Remember where they stopped",
        text: "Save the time as it changes and start from it next visit. Storing on every `timeupdate` would write several times a second, so store only when the whole second changes. `load_json` and `save_json` are the remember-settings recipe's.",
        code: `saved = load_json("talk-position")
at, set_at = state(saved["at"] if saved else 0.0)

def moved(seconds: float):
    if int(seconds) != int(at):
        save_json("talk-position", {"at": seconds})
    set_at(seconds)

# On the video: on_timeupdate=moved`,
      },
      {
        title: "Play the next video at the end",
        text: "Give the video a key, so a new one is a new element that starts from nothing, and move on in `on_ended`.",
        code: `on_ended=lambda: play(current + 1) if current + 1 < len(VIDEOS) else set_playing(False)`,
      },
      {
        title: "Full screen",
        text: "spidder has no full-screen prop: the Fullscreen API is a method on the element. Reach it through `@js` with a few lines of JavaScript that call `requestFullscreen()` on the element with an id you pass.",
        code: `@js("./fullscreen.js", name="enterFullscreen")
def enter_fullscreen(id: str): ...

Button("Full screen", on_click=lambda: enter_fullscreen("talk"))`,
      },
    ],
    pitfalls: [
      {
        title: "Expecting the time from on_play",
        text: "Only some events give a value: on a video, `on_timeupdate`, `on_seeking` and `on_seeked` give the time, `on_loadedmetadata` and `on_durationchange` the length, and a few others their value. `on_play`, `on_pause` and `on_ended` give nothing, so their handler takes no parameter. Read the time from the state `on_timeupdate` keeps.",
        mistake: "play_gives_no_value",
        fix: `on_play=lambda: set_playing(True),
on_timeupdate=set_at,`,
      },
      {
        title: "Putting the time on a source",
        text: "`current_time=` and the other playback props belong on the `video` (or `audio`), which is what plays. Its `source` children only offer files for the browser to choose from.",
        mistake: "time_on_source",
        fix: `video(
    source(src="/clock.webm", type="video/webm"),
    source(src="/clock.mp4", type="video/mp4"),
    current_time=at,
    on_timeupdate=set_at,
)`,
      },
      {
        title: "Playing with sound before anyone clicks",
        text: "Browsers usually refuse to play a video with sound until the person has clicked, tapped or pressed a key on the page. Here, playing always starts from a click or a key, so it is never refused. If you start it any other way, start it `muted=True`, and when it is refused, `on_pause` sets `playing` back to `False` so the button tells the truth.",
      },
      {
        title: "Captions from another site",
        text: "A `track` from another origin only loads if the video has `crossorigin=\"anonymous\"` and the server allows it. The files here come from a CDN that does. Your own files in `public/` need neither.",
      },
    ],
    keyboard: [
      { keys: ["Space"], action: "Play or pause, with the video focused (K too)" },
      { keys: ["←", "→"], action: "Back or forward 5 seconds" },
      { keys: ["M"], action: "Mute or unmute" },
      { keys: ["Tab"], action: "To the controls, and through the chapters list when it is open" },
      { keys: ["Esc"], action: "Close the chapters list" },
    ],
    related: ["audio-playlist", "image-gallery", "remember-settings"],
  },
  "audio-playlist": {
    exportName: "AudioPlaylist",
    intro:
      "A player for a list of tracks. Play and pause, previous and next, a seek bar, volume, and the list, where a click plays a track. When a track ends the next one starts; at the end of the list it stops, or with **Repeat** on goes round to the first. **Previous** goes back to the start of the track first, as most players do, and to the track before only near its start. The audio has no `controls=`, so it is never seen: the app's own buttons drive it through state. Each track gets its own `audio` element, keyed by the track, so a new track starts cleanly from nothing. The tracks come from the site's repository, so app.py runs on its own; in your own app, put them in `public/`.",
    uses: [
      { label: "Playback from state", href: "/docs/media#playback" },
      { label: "Events that give values", href: "/docs/media#events" },
      { label: "Lists and keys", href: "/docs/lists" },
      { label: "Testing media", href: "/docs/testing#media" },
      { label: "Slider", href: "/components/slider" },
      { label: "Switch", href: "/components/switch" },
    ],
    frameHeight: 640,
    keyLines: [
      {
        title: "One audio per track",
        from: "# One audio for the track playing",
        to: "for t in [track]",
        text: "A list of one, keyed by the track's id, makes each track a new `audio` element. The old one leaves with its time and its loaded file, and the new one starts at 0 and plays if `playing` is still `True`. Changing `src=` on one element would work too, but the element would keep the old track's state until the browser caught up, and `paused=` is only sent when `playing` changes.",
      },
      {
        title: "Playing a track",
        from: "def play(index: int):",
        to: "set_playing(True)",
        text: "Every way of changing track goes through `play`: a click in the list, Next, and the end of a track. It resets what belonged to the last track (the time, the length and any error) so nothing stale shows while the new one loads.",
      },
      {
        title: "What happens at the end",
        from: "def ended():",
        to: "set_at(0.0)",
        text: "`on_ended` gives no value, so `ended` takes none. It plays the next track, goes round with Repeat on, or stops on the first track, ready to play the list again.",
      },
      {
        title: "Previous restarts first",
        from: "def previous():",
        to: "play(current - 1)",
        text: "More than 3 seconds into a track, Previous goes to its start; nearer the start, to the track before. Setting `at` to 0 seeks the audio, because `current_time=at` is a prop.",
      },
    ],
    variations: [
      {
        title: "Shuffle",
        text: "Keep the order to play in as state, shuffled when shuffle is turned on, and step through it instead of through `TRACKS`. `random.sample` gives a shuffled copy, leaving the list it was given as it was.",
        code: `import random

IN_ORDER = list(range(len(TRACKS)))
order, set_order = state(IN_ORDER)

Switch(checked=order != IN_ORDER, on_change=lambda on: set_order(random.sample(IN_ORDER, len(IN_ORDER)) if on else IN_ORDER), label="Shuffle")`,
      },
      {
        title: "Show the browser's controls",
        text: "For a plain player, `controls=True` shows the browser's own controls, and state still follows them through the same events.",
        code: `audio(src="/morning.mp3", controls=True, on_timeupdate=set_at, on_ended=ended, className="w-full")`,
      },
    ],
    pitfalls: [
      {
        title: "autoplay with paused=",
        text: "`autoplay=True` and `paused=` both say whether it plays, and autoplay would win once the file loads, whatever state says. Keep `paused=`: with a new element per track, a track plays as soon as it appears whenever `playing` is `True`.",
        mistake: "autoplay_next",
        fix: `audio(src=f"/{TRACKS[current]}.mp3", paused=not playing, on_ended=ended, key=TRACKS[current])`,
      },
      {
        title: "Expecting a value from on_ended",
        text: "`on_ended` says the track has finished and nothing more, so its lambda takes no parameter. The time at the end is already in state, from `on_timeupdate`.",
        mistake: "ended_gives_no_value",
        fix: `on_ended=lambda: set_current(current + 1),`,
      },
      {
        title: "Testing an audio nobody sees",
        text: "`screen.find(css=\"audio\")` finds an audio with no controls, even though nobody can see it. That is what the tests use to say what it does: `fire(sound, \"ended\")` ends the track. Find it again after a change of track, since each track is a new element.",
      },
    ],
    keyboard: [
      { keys: ["Tab"], action: "To the buttons, the volume, Repeat and each track" },
      { keys: ["Enter"], action: "Press the focused button: play a track, Next, Previous" },
      { keys: ["←", "→"], action: "Change the volume, with it focused" },
      { keys: ["Space"], action: "Turn Repeat on or off, with it focused" },
    ],
    related: ["video-player", "image-gallery", "add-remove-rows"],
  },
  "image-gallery": {
    exportName: "ImageGallery",
    intro:
      "A grid of thumbnails that opens each photo large in a dialog, with **Previous** and **Next**, the arrow keys and a counter. Each thumbnail has `srcset=` and `sizes=`, so the browser picks the small file or the large one for the space it has, and `loading=\"lazy\"`, so it is fetched only as it scrolls near. `width=` and `height=` reserve its space before it loads, so nothing jumps. In the dialog, the photo shows a placeholder until `on_load` gives its size, and says so if `on_error` says it can't be loaded. The photos come from the site's repository, so app.py runs on its own; in your own app, put them in `public/`.",
    uses: [
      { label: "Images", href: "/docs/media#images" },
      { label: "Events that give values", href: "/docs/media#events" },
      { label: "Lists and keys", href: "/docs/lists" },
      { label: "Testing media", href: "/docs/testing#media" },
      { label: "Dialog", href: "/components/dialog" },
      { label: "Button", href: "/components/button" },
    ],
    frameHeight: 760,
    keyLines: [
      {
        title: "The right file for the space",
        from: "src=thumbnail(photo),",
        to: "loading=\"lazy\",",
        text: "`srcset=` lists the files and how wide each is, and `sizes=` says how wide the image will be drawn: about 220 pixels in the grid on a wide screen, half the screen on a phone. The browser works out the rest, taking the 1200-pixel file only on a screen dense enough to need it. `width=` and `height=` give the shape, so the grid is laid out before a single file arrives.",
      },
      {
        title: "A photo that loads afresh",
        from: "def Photo(photo: dict):",
        to: "loading = not size and not failed",
        text: "`on_load` on an image gives its size, as a dict with `width` and `height`; `on_error` gives nothing. The photo's own component keeps both, and is keyed by the photo, so moving to the next one makes a new `Photo` that starts loading from scratch, not one still showing the last photo's size.",
      },
      {
        title: "Round the ends",
        from: "def step(by: int):",
        to: "set_showing((showing + by) % count)",
        text: "`%` keeps the number between 0 and 5: one before the first is the last, one after the last is the first. Previous, Next and the arrow keys all use `step`.",
      },
      {
        title: "Arrow keys in the dialog",
        from: "def key(name: str):",
        to: "step(1)",
        text: "The keys are heard on the `section` around everything. Keys pressed inside the dialog reach it, because the dialog is inside the section. With no photo open, `key` does nothing.",
      },
    ],
    variations: [
      {
        title: "A link to each photo",
        text: "Keep the open photo in the address instead of in state, so a photo can be shared and Back closes it. The search-in-url recipe shows the pattern.",
        code: `_, query = location()
ids = [photo["id"] for photo in PHOTOS]
showing = ids.index(query["photo"]) if query.get("photo") in ids else -1

# Open with navigate(f"/?photo={photo['id']}"), close with navigate("/").`,
      },
      {
        title: "Captions under the thumbnails",
        text: "Wrap each thumbnail in a `figure` with a `figcaption`, and give the image its alt text there instead of an empty one, when the grid is the only place the photo appears.",
        code: `figure(
    img(src=thumbnail(photo), alt=photo["alt"], width=400, height=267, loading="lazy"),
    figcaption(photo["title"]),
)`,
      },
    ],
    pitfalls: [
      {
        title: "A caption inside the img",
        text: "`img` is a void element: it holds no children, only attributes. Put the caption beside it, in a `figcaption` or a `span`.",
        mistake: "caption_inside_img",
        fix: `figure(
    img(src="/photos/dusk.jpg", alt="A gradient from indigo to pink."),
    figcaption("Dusk, 1200 × 800"),
)`,
      },
      {
        title: "Expecting a reason from an image's on_error",
        text: "A browser says that an image failed, never why, so `on_error` on an `img` gives nothing. Say what you can in your own words.",
        mistake: "image_error_reason",
        fix: `img(src="/photos/dusk.jpg", alt="A gradient from indigo to pink.", on_error=lambda: set_failed(True))`,
      },
      {
        title: "Empty alt on the thumbnails",
        text: "The thumbnails have `alt=\"\"` because the button around each one already says \"Open Dusk\", and reading the description there too would say everything twice. The large photo in the dialog has the full description. An image that is the only way to learn what it shows always needs real alt text.",
      },
    ],
    keyboard: [
      { keys: ["Tab"], action: "To each thumbnail" },
      { keys: ["Enter"], action: "Open the focused photo" },
      { keys: ["←", "→"], action: "The photo before or after, in the dialog" },
      { keys: ["Esc"], action: "Close the dialog" },
    ],
    related: ["video-player", "audio-playlist", "search-in-url"],
  },
};

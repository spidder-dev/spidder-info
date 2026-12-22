import { CodeBlock } from "@/components/docs/CodeBlock";
import { LiveExample } from "@/components/docs/LiveExample";
import { A, C, Callout, H3, List, P, Step, Strong } from "@/components/docs/prose";
import { ChapterLayout, Definition, Part, Recap } from "@/components/learn/ChapterLayout";
import { Quiz } from "@/components/learn/Quiz";
import { WireMap } from "@/components/learn/WireMap";
import { ErrorTerminal } from "@/components/sections/ErrorTerminal";
import { readError, readLearnDemo } from "@/lib/demos";
import { chapterHref } from "@/lib/learn";
import { chapterMetadata } from "@/lib/metadata";

export const metadata = chapterMetadata("media");

export default async function Page() {
  const [player, photoCard, onDiv, autoplay, playValue] = await Promise.all([
    readLearnDemo("player"),
    readLearnDemo("photo_card"),
    readError("media_prop_on_div"),
    readError("autoplay_and_paused"),
    readError("play_value"),
  ]);

  return (
    <ChapterLayout
      slug="media"
      learn={[
        "give an image words for people who can't see it, and the space it will take",
        "know when an image has loaded or failed, and show something in its place",
        "play, pause and seek a video from state, and keep state in step with what the video does by itself",
        "show where a video is and how long it is, from its events",
        "know why a video with sound won't start on its own, and what happens when the browser says no",
      ]}
    >
      <Part id="two-sides" kind="concept" title="An element with a mind of its own">
        <P>
          Every element so far did what its state said and nothing else. A <C>p</C> shows its text until you change
          it. Images, video and audio are different: they load from the network, which takes time and can fail, and a
          video plays on by itself, reaches its end, and can be paused by someone using its controls or by the phone
          for a call.
        </P>
        <P>
          So information flows both ways. <Strong>State says what you want</Strong>: play, go to 0:15, half volume.{" "}
          <Strong>Events say what happened</Strong>: it started, it is at 0:07, it is 20 seconds long, it ended, it
          failed. A spidder component wires both:
        </P>
        <CodeBlock
          lang="python"
          code={`playing, set_playing = state(False)

video(
    src="/media/clock.mp4",
    paused=not playing,                     # state -> video: play or pause
    on_play=lambda: set_playing(True),      # video -> state: it started
    on_pause=lambda: set_playing(False),    # video -> state: it stopped
)
button("Pause" if playing else "Play", on_click=lambda: set_playing(not playing))`}
        />
        <Definition term="Playback props">
          <C>paused=</C>, <C>current_time=</C>, <C>volume=</C> and <C>playback_rate=</C> on a <C>video</C> or an{" "}
          <C>audio</C>. Each is a wire like any attribute: when the state it reads changes, spidder sets it on the
          video. The button never touches the video. It changes <C>playing</C>, and the wire does the rest.
        </Definition>
        <P>
          Why also listen to <C>on_play</C> and <C>on_pause</C>? Because the video can stop without your button. When
          it reaches its end, the video pauses itself. Without <C>on_pause</C>, <C>playing</C> would still be{" "}
          <C>True</C> and the button would still say Pause. With it, state follows the video, and the button can&apos;t
          lie.
        </P>
      </Part>

      <Part id="images" kind="concept" title="Images that say what they show">
        <P>
          An image needs two things besides its address. <C>alt=</C> is what someone who can&apos;t see it hears from
          a screen reader, and what shows if the image fails. Say what the image shows, not that it is an image:{" "}
          <C>alt=&quot;A red bicycle against a wall&quot;</C>, not <C>alt=&quot;image&quot;</C>. An image that is only
          decoration gets <C>alt=&quot;&quot;</C>, so the screen reader skips it. Leave <C>alt</C> out and{" "}
          <C>spidder build</C> warns you:
        </P>
        <CodeBlock
          lang="bash"
          code={`warning: card.py:9: an \`img\` in \`Card\` has no \`alt=\`, so someone who can't see it doesn't know what it shows. Say what it shows, e.g. \`alt="A red bicycle"\`, or write \`alt=""\` if it is only decoration, so a screen reader skips it`}
        />
        <P>
          <C>width=</C> and <C>height=</C> are the image&apos;s own size. The browser uses them to keep its space before
          the file arrives, so the text below doesn&apos;t jump down when it does. Your classes still decide how big it
          looks.
        </P>
        <H3>Loaded, or not</H3>
        <P>
          Two events say how the load went. <C>on_load</C> gives the image&apos;s own size, as a dict:{" "}
          <C>{"{"}&quot;width&quot;: 1200, &quot;height&quot;: 800{"}"}</C>. <C>on_error</C> runs when it couldn&apos;t
          load. Keep each in state, and the page can show a placeholder until the image arrives, and a message if it
          never does. Try the third button:
        </P>
        <LiveExample src="/live/learn/photo_card.js" exportName="PhotoCard" title="photo_card.py, compiled and running" />
        <CodeBlock lang="python" title="photo_card.py" code={photoCard.python} />
        <List>
          <li>
            <C>size</C> starts as <C>None</C>. While it is, and nothing has failed, &quot;Loading…&quot; shows over the
            image&apos;s space.
          </li>
          <li>
            <C>on_load=set_size</C> stores the dict, which takes the placeholder away and adds the size to the caption.
          </li>
          <li>
            <C>show()</C> clears <C>size</C> and <C>broken</C> when you pick another photo. Each photo starts again
            from &quot;Loading…&quot;, and one photo&apos;s error isn&apos;t shown under the next.
          </li>
        </List>
      </Part>

      <Part id="build" kind="build" title="Build a video player">
        <Step n={1} title="Write it">
          <CodeBlock lang="python" title="player.py" code={player.python} />
          <List>
            <li>
              The state comes in two groups. <C>playing</C>, <C>at</C>, <C>volume</C>, <C>muted</C> and <C>speed</C>{" "}
              are what we want, and go to the video through <C>paused=</C>, <C>current_time=</C>, <C>volume=</C>,{" "}
              <C>muted=</C> and <C>playback_rate=</C>. <C>length</C>, <C>ended</C> and <C>problem</C> are what only the
              video knows, and come from its events.
            </li>
            <li>
              Some events give a value. <C>on_timeupdate</C> gives where the video is, in seconds, a few times a second,
              so <C>on_timeupdate=set_at</C> keeps <C>at</C> current. <C>on_loadedmetadata</C> gives its length, or{" "}
              <C>None</C> if the browser can&apos;t tell yet, hence <C>seconds or 0.0</C>.
            </li>
            <li>
              <C>on_error</C> gives a sentence saying what went wrong, ready to show.
            </li>
            <li>
              The slider, &minus;5 s and +5 s only set <C>at</C>. The speed <C>select</C> gives a string, as a select
              always does, so <C>playback_rate=float(speed)</C>.
            </li>
            <li>
              At the end the button says Replay: one click sets <C>at</C> back to 0 and <C>playing</C> to{" "}
              <C>True</C>, in one handler.
            </li>
          </List>
        </Step>
        <Step n={2} title="Run it">
          <LiveExample src="/live/learn/player.js" exportName="Player" title="player.py, compiled and running" />
          <P>
            Play it, drag the slider, try the speeds, and let it reach the end. Captions come from the{" "}
            <C>track</C>: a WebVTT file with a line for each five seconds.
          </P>
        </Step>
        <Step n={3} title="Read its wires">
          <WireMap explain={player.explain} />
          <P>
            <C>at</C> has wires both ways round. The video writes it, through <C>on_timeupdate</C>, and it writes the
            video, through <C>current_time=</C>, as well as the slider and the time on the right. That looks like a
            loop: the video says it is at 7.2, state sends it to 7.2. spidder only seeks when the new time is more than
            a quarter of a second from where the video is. So the loop does nothing, and the video plays smoothly,
            until you move <C>at</C> yourself.
          </P>
        </Step>
      </Part>

      <Part id="autoplay" kind="concept" title="Why it won't start on its own">
        <P>
          Browsers don&apos;t let a page make noise before the person has clicked on it, tapped it or pressed a key.
          Until then, a video or an audio with sound won&apos;t start. That rules out two things:
        </P>
        <List>
          <li>
            <C>autoplay=True</C> works only with <C>muted=True</C>. It suits a silent background loop.{" "}
            <C>spidder build</C> warns about autoplay with sound.
          </li>
          <li>
            <C>playing, set_playing = state(True)</C>, playing as soon as the page opens, is usually refused too. When
            it is, spidder tells you: the video gets an <C>error</C>, with the sentence &quot;The browser wouldn&apos;t start the video
            before someone clicked on the page: start it from a button, or mute it.&quot;, and a <C>pause</C>, so{" "}
            <C>playing</C> goes back to <C>False</C> and the button says Play.
          </li>
        </List>
        <CodeBlock
          lang="python"
          title="A background loop: silent, so allowed"
          code={`video(src="/media/waves.mp4", autoplay=True, muted=True, loop=True, playsinline=True, aria_hidden="true")`}
        />
        <Callout kind="tip" title="Start from a button">
          Started from a click, as the player above is, a video with sound always plays. That is the pattern to reach
          for.
        </Callout>
      </Part>

      <Part id="mistakes" kind="build" title="Mistakes you will make">
        <div className="my-6">
          <ErrorTerminal
            errors={[
              { id: "media_prop_on_div", label: "paused= on the wrong element", file: "media_prop_on_div.py", output: onDiv },
              { id: "autoplay_and_paused", label: "autoplay= and paused=", file: "autoplay_and_paused.py", output: autoplay },
              { id: "play_value", label: "A value from on_play", file: "play_value.py", output: playValue },
            ]}
          />
        </div>
        <List>
          <li>
            <Strong>A playback prop on the wrong element.</Strong> <C>paused=</C> and the rest go on the{" "}
            <C>video</C> or <C>audio</C> itself, not on a <C>div</C> around it.
          </li>
          <li>
            <Strong>Two props saying the same thing.</Strong> <C>autoplay=True</C> and <C>paused=</C> both say whether it
            plays. Keep <C>paused=</C>, which state can change.
          </li>
          <li>
            <Strong>Expecting a value from every event.</Strong> <C>on_play</C>, <C>on_pause</C> and <C>on_ended</C>{" "}
            give nothing. Read where the video is from <C>on_timeupdate</C>.
          </li>
          <li>
            <Strong>Forgetting the events.</Strong> With <C>paused=not playing</C> and no <C>on_pause</C>, the video
            stops at its end, but <C>playing</C> stays <C>True</C>. The button says Pause on a video that has stopped,
            and the first click only turns the label back to Play.
          </li>
        </List>
      </Part>

      <Part id="testing" kind="concept" title="Testing a player">
        <P>
          In a test no file plays, so nothing happens by itself. You say what happened with <C>fire()</C>, and read what
          the video reports. The <A href={chapterHref("testing")}>Testing</A> chapter shows how tests work. This is
          what one for the player looks like:
        </P>
        <CodeBlock
          lang="python"
          title="tests/test_player.py"
          code={`from spidder.testing import click, fire, render

from components.player import Player


def test_replays_from_the_start():
    screen = render(Player())
    talk = screen.find(css="video")
    fire(talk, "loadedmetadata", duration=20)
    click(screen.find(role="button", name="Play"))
    assert not talk.paused
    fire(talk, "ended")
    assert talk.paused
    click(screen.find(role="button", name="Replay"))
    assert talk.current_time == 0 and not talk.paused`}
        />
        <P>
          The app&apos;s own <C>paused=</C> and <C>current_time=</C> work in a test as in a browser:{" "}
          <C>click()</C> on Play sets <C>playing</C>, which plays the video, which sends <C>play</C>. See{" "}
          <A href="/docs/media#testing">Images, video and audio</A> for everything <C>fire()</C> takes.
        </P>
      </Part>

      <Part id="check" kind="concept" title="Check yourself">
        <Quiz
          questions={[
            {
              question: "A video reaches its end. Which handler keeps `playing` true to what the video is doing?",
              options: [
                { text: "on_pause=lambda: set_playing(False)", correct: true },
                { text: "None: paused=not playing already says it" },
                { text: "on_timeupdate=set_at" },
              ],
              explanation: "paused= only sends state to the video. When the video stops by itself, only its events can tell state.",
            },
            {
              question: "What does on_loadedmetadata give while the browser doesn't know the length yet?",
              options: [
                { text: "0" },
                { text: "None", correct: true },
                { text: "Nothing: it waits until it knows" },
              ],
              explanation: "None while unknown, and inf for a live stream, so `seconds or 0.0` gives a number to show.",
            },
            {
              question: "A decorative divider image: what should its alt be?",
              options: [
                { text: "Leave alt out" },
                { text: "alt=\"divider\"" },
                { text: "alt=\"\"", correct: true },
              ],
              explanation: "alt=\"\" tells a screen reader to skip it. Leaving alt out makes some read the file's name, and spidder warns.",
            },
            {
              question: "The page opens with playing = state(True), on a video with sound. What happens?",
              options: [
                { text: "It plays at once" },
                { text: "Usually the browser refuses: on_error gets a sentence saying so, and on_pause sets playing back to False", correct: true },
                { text: "spidder won't compile it" },
              ],
              explanation: "Browsers start sound only once the person has clicked, tapped or pressed a key on the page. Start it from a button, or mute it.",
            },
          ]}
        />
      </Part>

      <Part id="recap" kind="concept" title="Recap">
        <Recap
          points={[
            <>Give every <C>img</C> an <C>alt</C> that says what it shows, or <C>alt=&quot;&quot;</C> for decoration, and its <C>width</C> and <C>height</C>.</>,
            <><C>on_load</C> gives an image&apos;s size and <C>on_error</C> says it failed: keep them in state to show a placeholder or a message.</>,
            <>State says what a video should do, through <C>paused=</C>, <C>current_time=</C>, <C>volume=</C> and <C>playback_rate=</C>. Its events say what it did: keep state in step with them.</>,
            <><C>on_timeupdate</C> gives the time and <C>on_loadedmetadata</C> the length. <C>current_time=at</C> with <C>on_timeupdate=set_at</C> doesn&apos;t stutter.</>,
            <>Start sound from a button: browsers refuse it before the person has clicked. <C>autoplay=True</C> needs <C>muted=True</C>.</>,
          ]}
        />
      </Part>
    </ChapterLayout>
  );
}

import { CodeBlock } from "@/components/docs/CodeBlock";
import { A, C, Callout, H3, List, P, Step, Strong, Table } from "@/components/docs/prose";
import { ChapterLayout, Definition, Part, Recap, Timeline } from "@/components/learn/ChapterLayout";
import { Quiz } from "@/components/learn/Quiz";
import { StandInApi } from "@/components/learn/StandInApi";
import { WireMap } from "@/components/learn/WireMap";
import { ErrorTerminal } from "@/components/sections/ErrorTerminal";
import { readError, readLearnDemo } from "@/lib/demos";
import { chapterHref } from "@/lib/learn";
import { chapterMetadata } from "@/lib/metadata";

export const metadata = chapterMetadata("uploads");

/** The lines of a compiled module that mention any of `words`, trimmed, in order. */
function linesWith(code: string, words: string[]): string {
  return code
    .split("\n")
    .filter((line) => words.some((w) => line.includes(w)))
    .map((line) => line.trim())
    .join("\n");
}

export default async function Page() {
  const [avatar, photos, picker, fileValue, cancelProp, fetchProgress] = await Promise.all([
    readLearnDemo("avatar"),
    readLearnDemo("photos"),
    readLearnDemo("photo_picker"),
    readError("file_value"),
    readError("cancel_prop"),
    readError("fetch_progress"),
  ]);
  const dropCode = linesWith(photos.compiled, ["__rt.dropZone(", "__rt.dragEdge(", "__rt.dropped("]);
  const sendCode = linesWith(photos.compiled, ["__rt.send("]);

  return (
    <ChapterLayout
      slug="uploads"
      learn={[
        "take files from a file input: a list of dicts with a name, a size and a type",
        "show a picked image before it is sent, with preview()",
        "upload a file on its own, or several in a form beside other values, and show how far it has got",
        "cancel an upload, and take files dropped on the page",
        "do all of it with spidder.ui's FilePicker and MultiFilePicker, which also check types and sizes",
      ]}
    >
      <Part id="files" kind="concept" title="A picked file is a dict">
        <P>
          The chapter on <A href={chapterHref("sending")}>sending data</A> sent JSON and text. Plenty of apps also need to send a
          file: a profile photo, a signed PDF, a spreadsheet to import. The file starts on the person&apos;s computer, and
          only they can choose it, through the browser&apos;s file input:
        </P>
        <CodeBlock
          lang="python"
          code={`files, set_files = state([])

input(type="file", multiple=True, on_change=lambda chosen: set_files(chosen))`}
        />
        <P>
          A file input&apos;s <C>on_change</C> receives the files picked, as a <Strong>list</Strong>, even when only one
          can be picked. Each file is a dict with three keys:
        </P>
        <Table
          head={["Key", "Holds", "For example"]}
          rows={[
            [<C key="a">&quot;name&quot;</C>, "the file's name, without its folder", <C key="b">&quot;beach.jpg&quot;</C>],
            [<C key="a">&quot;size&quot;</C>, "its size in bytes, an int", <C key="b">482113</C>],
            [<C key="a">&quot;type&quot;</C>, <>its <Strong key="s">MIME type</Strong>, or <C key="c">&quot;&quot;</C> when the browser can&apos;t tell</>, <C key="b">&quot;image/jpeg&quot;</C>],
          ]}
        />
        <P>
          It is an ordinary dict to your code: <C>f[&quot;name&quot;]</C>, <C>f[&quot;size&quot;] / 1000</C>,{" "}
          <C>f[&quot;type&quot;].startswith(&quot;image/&quot;)</C>, a list comprehension that keeps the images, or{" "}
          <C>len(files)</C>. Behind it, spidder keeps the file itself, the bytes that will be sent. You never touch them,
          but they travel with the dict: <C>{"{"}**file, &quot;note&quot;: text{"}"}</C> keeps the file, and so does
          putting it in a list or in state. <C>str(f)</C>, <C>f.keys()</C> and JSON show only the three keys.
        </P>
        <H3>The input&apos;s attributes</H3>
        <Table
          head={["Attribute", "Does"]}
          rows={[
            [<C key="a">accept=</C>, <>which types the browser offers: <C key="b">&quot;image/*&quot;</C>, <C key="c">&quot;.pdf&quot;</C>, <C key="d">&quot;.png,.jpg&quot;</C>. It is a hint to the browser&apos;s dialog, not a check: a person can still choose &quot;All files&quot;.</>],
            [<C key="a">multiple=True</C>, "lets the person pick several files at once"],
            [<C key="a">capture=</C>, <>on a phone, opens the camera: <C key="b">&quot;user&quot;</C> for the front one, <C key="c">&quot;environment&quot;</C> for the back</>],
          ]}
        />
        <P>
          There is no <C>value=</C>. A page can&apos;t choose files for someone, so the browser doesn&apos;t let it set a
          file input&apos;s value, and the compiler stops you trying. Keep what they pick in state instead, as above.
        </P>
        <Definition term="MIME type">
          A label for what kind of data a file holds, in two parts: <C>image/png</C>, <C>application/pdf</C>,{" "}
          <C>text/csv</C>. The browser works it out from the file&apos;s name, and servers use it to decide how to read the
          bytes.
        </Definition>
      </Part>

      <Part id="avatar" kind="build" title="Build a profile photo upload">
        <Step n={1} title="The server">
          <P>
            As in the last chapter, the demos talk to a <Strong>stand-in server that runs in your browser</Strong>. Your
            files never leave your computer: it reads only their names, types and sizes, and logs what each request
            carried. To make the progress bar something you can watch, it takes uploads at about 300 KB a second.
          </P>
          <Table
            head={["Request", "Answer"]}
            rows={[
              [<C key="a">PUT /learn-api/avatar</C>, <>a file as its own body; answers <C key="b">{"{"}&quot;type&quot;: ..., &quot;size&quot;: ...{"}"}</C></>],
              [<C key="a">POST /learn-api/photos</C>, <>a form with an <C key="b">album</C> and files; answers the album and the files it saved</>],
            ]}
          />
        </Step>
        <Step n={2} title="Write it">
          <CodeBlock lang="python" title="avatar.py" code={avatar.python} />
          <List>
            <li>
              <C>photo</C> starts as <C>None</C>. The input&apos;s <C>on_change</C> takes the first file of the list, or{" "}
              <C>None</C> if the person cancelled the dialog.
            </li>
            <li>
              The input is <C>sr-only</C>, hidden but still there, inside a <C>label</C>. Clicking a label clicks the
              input in it, so the styled label opens the file dialog. This is the usual way to give a file input your own
              look.
            </li>
            <li>
              <C>preview(photo)</C> gives the address of the picked file, which <C>img(src=...)</C> can show before
              anything is sent.
            </li>
            <li>
              <C>put</C> is unpacked into <Strong>five</Strong> names. The fifth, <C>progress</C>, goes from 0 to 100 as
              the file is sent. The button shows it, and so does the bar&apos;s <C>width</C>.
            </li>
            <li>
              <C>upload(photo)</C> sends the file on its own: its bytes are the whole body.
            </li>
          </List>
        </Step>
        <Step n={3} title="Run it">
          <P>
            Choose a photo, see it, and upload it. A large one takes a few seconds, so you can watch the percentage climb.
            Then tick <Strong>Fail the next change</Strong> and upload again.
          </P>
          <StandInApi src="/live/learn/avatar.js" exportName="Avatar" title="avatar.py, compiled and running" />
        </Step>
        <Step n={4} title="Read its wires">
          <WireMap explain={avatar.explain} />
          <P>
            <C>progress</C> is a live value set by the request, like <C>uploading</C>. It has two wires, to the
            button&apos;s text and to the bar&apos;s <C>style</C>. Each step of the upload writes those two places and
            nothing else.
          </P>
        </Step>
      </Part>

      <Part id="preview" kind="concept" title="Showing a file before it is sent">
        <P>
          An <C>img</C> needs an address, and a file on someone&apos;s disk doesn&apos;t have one. <C>preview(file)</C>{" "}
          asks the browser to make one: a <Strong>blob URL</Strong> such as <C>blob:https://example.com/7c1f…</C>, which
          points at the file in memory and works only in this tab.
        </P>
        <P>
          Each address holds its file in memory until it is freed, so spidder frees them for you. Each place that shows a
          preview keeps one address. It keeps the same one while the file stays the same, frees it when the file changes,
          and frees it when that part of the page goes away. A gallery that someone fills and empties all afternoon
          doesn&apos;t hold on to every picture.
        </P>
        <List>
          <li>
            <C>preview(None)</C> is <C>None</C>, which leaves the <C>img</C> with no picture.
          </li>
          <li>
            <C>preview()</C> takes a picked file, from a file input or a drop. Anything else, such as a dict you made
            yourself, raises <C>TypeError</C> when the page runs.
          </li>
          <li>
            Use it for images, and for video or audio with their own elements. A PDF or a spreadsheet has no picture to
            show: show its name and size.
          </li>
        </List>
        <Definition term="Blob URL">
          An address the browser makes for data it holds, such as a picked file, so that an <C>img</C> or a link can use
          it. It lives only in the tab that made it, and holds the data until it is freed.
        </Definition>
      </Part>

      <Part id="sent" kind="concept" title="What gets sent">
        <P>
          <C>post</C>, <C>put</C>, <C>patch</C> and <C>delete</C> look at what you pass them. Before this chapter, that
          was JSON or text. With files there are two more cases:
        </P>
        <Table
          head={["You pass", "It goes as", "Content-Type"]}
          rows={[
            [<C key="a">upload(photo)</C>, "the file's bytes, as the whole body", <>the file&apos;s own type, such as <C key="b">image/png</C></>],
            [<C key="a">upload({"{"}&quot;album&quot;: album, &quot;photos&quot;: files{"}"})</C>, "a form, holding the files and the other values", <C key="b">multipart/form-data</C>],
            [<C key="a">upload({"{"}&quot;album&quot;: album{"}"})</C>, "JSON, as before: no file in it", <C key="b">application/json</C>],
          ]}
        />
        <H3>A form holding files</H3>
        <P>
          A dict becomes a form as soon as one of its values is a file, or a list holding one. This is what an HTML form
          sends when it has a file field, so every Python web framework reads it:
        </P>
        <List>
          <li>A file goes as a file, with its name.</li>
          <li>
            A list goes as its key once per item: <C>&quot;photos&quot;: files</C> sends three <C>photos</C> fields for
            three files.
          </li>
          <li>
            Any other value goes as text, written as Python&apos;s <C>str()</C> writes it: <C>True</C>, <C>3.5</C>,{" "}
            <C>None</C>. That last one is worth watching: a <C>None</C> arrives as the text <C>&quot;None&quot;</C>, so
            leave out a value you don&apos;t have.
          </li>
        </List>
        <P>The server reads it with what it already has for forms. For the photos form:</P>
        <CodeBlock
          lang="python"
          title="FastAPI"
          code={`@app.post("/api/photos")
async def photos(album: str = Form(), photos: list[UploadFile] = File()):
    return {"album": album, "saved": [{"name": p.filename, "size": p.size} for p in photos]}`}
        />
        <CodeBlock
          lang="python"
          title="Flask"
          code={`@app.post("/api/photos")
def photos():
    album = request.form["album"]
    saved = [{"name": p.filename} for p in request.files.getlist("photos")]
    return {"album": album, "saved": saved}`}
        />
        <P>
          Django reads the same form as <C>request.POST[&quot;album&quot;]</C> and{" "}
          <C>request.FILES.getlist(&quot;photos&quot;)</C>.
        </P>
        <H3>A file on its own</H3>
        <P>
          <C>upload(photo)</C> sends just the bytes, with the file&apos;s type as <C>Content-Type</C>. There is no name in
          it, since a body has nowhere to put one: put it in the URL if the server needs it, or send a form. Pass{" "}
          <C>headers=</C> with a <C>Content-Type</C> of your own and spidder uses yours.
        </P>
        <Callout kind="note" title="Only what an app uses ships">
          The code that builds forms, reports progress, makes previews and takes drops ships only in apps that use it. An
          app that sends JSON gains nothing from this chapter.
        </Callout>
      </Part>

      <Part id="progress" kind="concept" title="Progress, and how it is measured">
        <CodeBlock lang="python" code={`upload, uploading, error, answer, progress = post("/api/photos")`} />
        <P>
          Asking for a fifth name changes how the request is sent. The browser&apos;s <C>fetch</C>, which spidder normally
          uses, can&apos;t report how much of a body has gone. The older <C>XMLHttpRequest</C> can, so a request whose
          progress you read is sent with that instead. You don&apos;t see the difference: the answer, the error and{" "}
          <C>then=</C> work exactly as before. The compiler picks the transport from the line above:
        </P>
        <CodeBlock lang="javascript" title="photos.js (development build)" code={sendCode} />
        <P>
          The last argument, <C>__rt.xhrFetch</C>, is there only because <C>progress</C> was unpacked. With four names it
          isn&apos;t, and the request goes with <C>fetch</C>.
        </P>
        <Table
          head={["When", "progress is"]}
          rows={[
            ["before the first upload", <C key="a">0</C>],
            ["as the body goes up", "a whole number, from 0 to 100"],
            ["once the server has answered", <C key="a">100</C>],
            ["after Cancel", <C key="a">0</C>],
            ["when it fails", "wherever it had got to, beside the error"],
          ]}
        />
        <P>
          Progress measures the trip <Strong>to</Strong> the server. On a fast connection, or on your own machine, a small
          file reaches 100 almost at once. The server may still be working, so the request stays out, and{" "}
          <C>uploading</C> stays <C>True</C>, until it answers. To see the bar move while you develop, slow the network
          in your browser&apos;s DevTools, under Network, such as &quot;Slow 4G&quot;.
        </P>
      </Part>

      <Part id="photos" kind="build" title="Build a photo uploader you can drop onto">
        <Step n={1} title="Write it">
          <CodeBlock lang="python" title="photos.py" code={photos.python} />
          <List>
            <li>
              <C>is_new_image</C> is a plain helper that keeps images whose names aren&apos;t in the list yet. The input
              and the drop both use it, so picking the same photo twice adds it once.
            </li>
            <li>
              <C>files + [f for f in chosen if ...]</C> adds to what is there, rather than replacing it. Removing one
              filters it out by name.
            </li>
            <li>
              <C>on_drop=lambda dropped: ...</C> receives the files dropped on the area, the same list of dicts a file
              input gives.
            </li>
            <li>
              <C>on_dragenter</C> and <C>on_dragleave</C> keep <C>over</C>, which lights the area up while files are
              held over it.
            </li>
            <li>
              <C>upload({"{"}&quot;album&quot;: album, &quot;photos&quot;: files{"}"})</C> sends a form.{" "}
              <C>then=</C> empties the list once the server has saved them.
            </li>
            <li>
              <C>on_click=upload.cancel</C> stops the upload.
            </li>
          </List>
        </Step>
        <Step n={2} title="Run it">
          <P>
            Choose a few photos, or drag some in from your desktop. Then:
          </P>
          <List ordered>
            <li>
              Upload, and watch the log: one <C>POST</C> carrying a form, the album as text and each photo as a file.
            </li>
            <li>
              Upload again, and press <Strong>Cancel</Strong> halfway. The log says <C>cancelled</C>, the bar goes, no
              error shows, and your photos are still there: <C>then=</C> didn&apos;t run.
            </li>
            <li>
              Drop a file just beside the dashed area. Nothing happens: the browser doesn&apos;t open it in place of the
              page.
            </li>
          </List>
          <StandInApi src="/live/learn/photos.js" exportName="Photos" title="photos.py, compiled and running" />
          <Callout kind="note" title="On a phone">
            There is nothing to drag a file from on most phones, so give every drop area a way to pick, as this one does.
          </Callout>
        </Step>
        <Step n={3} title="Read its wires">
          <WireMap explain={photos.explain} />
          <P>
            <C>uploading</C> has four wires: the Upload and Cancel buttons, whether the bar shows, and every row&apos;s
            Remove button, so a photo can&apos;t be taken out of a form that is already on its way.
          </P>
        </Step>
      </Part>

      <Part id="dropping" kind="concept" title="Dropping files">
        <P>
          Dragging a file onto a web page has a surprising default: the browser opens the file, replacing your app. An app
          that wants drops has to tell the browser, at the right moments, that it will take them. spidder does that for any
          element with <C>on_drop</C>. These are the lines it wrote for the drop area above:
        </P>
        <CodeBlock lang="javascript" title="photos.js (development build)" code={dropCode} />
        <Table
          head={["What spidder does", "Why"]}
          rows={[
            [<C key="a">__rt.dropZone(el)</C>, "tells the browser this element takes files, so the pointer shows a copy, not a no-entry sign"],
            [<C key="a">__e.preventDefault()</C>, "stops the browser opening the dropped file in place of the app"],
            [<C key="a">__rt.dropped(__e)</C>, <>gives your lambda the files as a list of dicts, as <C key="b">on_change</C> does</>],
            ["refuses drops elsewhere", "while a drop area is on the page, a file dropped beside it does nothing, rather than replacing the app"],
            [<C key="a">__rt.dragEdge(__e)</C>, <>lets <C key="b">on_dragenter</C> and <C key="c">on_dragleave</C> fire only at the area&apos;s own edge</>],
          ]}
        />
        <H3>Why the edge matters</H3>
        <P>
          The browser fires <C>dragenter</C> and <C>dragleave</C> every time a drag crosses <Strong>any</Strong> edge,
          including the edges of the text and button inside your area. A highlight switched on by enter and off by leave
          flickers off as soon as the pointer passes over the label in the middle. spidder counts those crossings for you,
          so your <C>on_dragenter</C> runs when the drag first comes in and your <C>on_dragleave</C> when it finally goes
          out. Your two lambdas stay one line each.
        </P>
        <Timeline
          steps={[
            { label: "A file is dragged over the area", body: <><C>on_dragenter</C> runs: <C>over</C> becomes <C>True</C>, and one wire writes the class.</> },
            { label: "It crosses the label inside", body: <>The browser fires a leave and an enter. spidder sees that the drag is still inside, and runs neither.</> },
            { label: "It is dropped", body: <><C>on_drop</C> runs with the files: the list grows, and <C>over</C> goes back to <C>False</C>.</> },
          ]}
        />
        <P>
          A drop can hold any file, such as a PDF dropped onto your photo area. A file input&apos;s <C>accept=</C> limits the
          dialog but not a drop, so filter in <C>on_drop</C>, as <C>is_new_image</C> does.
        </P>
      </Part>

      <Part id="cancel" kind="concept" title="Cancelling">
        <P>
          The function <C>post</C> gives has a method of its own, <C>cancel</C>. Call it to stop that function&apos;s
          request if it is still out:
        </P>
        <CodeBlock
          lang="python"
          code={`Button("Cancel", disabled=not uploading, on_click=upload.cancel)
on_click=lambda: (upload.cancel(), set_files([]))   # and do something else too`}
        />
        <Table
          head={["After cancel()", "Is"]}
          rows={[
            [<C key="a">uploading</C>, <><C key="b">False</C>, at once</>],
            [<C key="a">progress</C>, <C key="b">0</C>],
            [<C key="a">error</C>, <><C key="b">None</C>: cancelling isn&apos;t a failure</>],
            [<C key="a">then=</C>, "not run, and an answer that arrives anyway is ignored"],
            ["the request", "aborted, so the browser stops sending the body"],
          ]}
        />
        <P>
          With nothing out, <C>cancel()</C> does nothing. It works on any request from <C>post</C>, <C>put</C>,{" "}
          <C>patch</C> or <C>delete</C>, not only uploads, and leaving the page still cancels by itself, as in the last
          chapter.
        </P>
        <Callout kind="warning" title="The server may already have it">
          Cancelling stops the browser. If the whole body had already arrived, the server may have saved it before the
          cancel. For an upload that matters, have the server answer with what it kept, and show that.
        </Callout>
      </Part>

      <Part id="library" kind="build" title="The same, from the component library">
        <P>
          Everything above is worth knowing, and most apps need it with checks too: is this file a type we take, is it
          too big, have we room for another? <C>spidder.ui</C> has two pickers that do all of it, built from exactly what
          this chapter covered:
        </P>
        <CodeBlock lang="python" title="photo_picker.py" code={picker.python} />
        <StandInApi src="/live/learn/photo_picker.js" exportName="PhotoPicker" title="photo_picker.py, compiled and running" light />
        <Table
          head={["Component", "Takes"]}
          rows={[
            [<A key="a" href="/components/file-picker">FilePicker</A>, <>one file: <C key="b">file</C> and <C key="c">on_change</C>, which receives the new file or <C key="d">None</C></>],
            [<A key="a" href="/components/multi-file-picker">MultiFilePicker</A>, <>a list: <C key="b">files</C> and <C key="c">on_change</C>, which receives the new list. <C key="d">view=&quot;grid&quot;</C> shows tiles</>],
            [<A key="a" href="/components/file-thumbnail">FileThumbnail</A>, "a picked file's picture anywhere else: the image, or a page with its extension"],
          ]}
        />
        <List>
          <li>
            <Strong>Clicking and dropping both work</Strong>, with the edge-only highlight from above.
          </li>
          <li>
            <Strong><C>accept=</C> and <C>max_size=</C> are checked</Strong>, for dropped files too, which the
            browser&apos;s own <C>accept</C> doesn&apos;t. A file that breaks one is turned away with a message that names
            it: &quot;notes.txt wasn&apos;t added: it isn&apos;t an accepted type.&quot;
          </li>
          <li>
            <Strong><C>MultiFilePicker</C> adds, rather than replaces</Strong>. It skips a file already in the list (the
            same name and size), and stops at <C>max_files</C>, saying so.
          </li>
          <li>
            <Strong><C>uploading=</C> and <C>progress=</C></Strong> are <C>post</C>&apos;s second and fifth names. They
            show a bar under the files and lock them while they go. <C>error=</C> shows the picker in red with the
            message.
          </li>
          <li>
            <Strong>Sizes are counted in thousands</Strong>, as <C>max_size=2_000_000</C> is written: 2,000,000 bytes
            reads &quot;2 MB&quot;.
          </li>
          <li>
            Cancel is <C>on_click=upload.cancel</C>, on spidder.ui&apos;s <C>Button</C> as on a plain <C>button</C>.
          </li>
        </List>
        <P>
          The <A href="/components/file-picker">components pages</A> list every prop, and the pickers&apos; source is
          ordinary spidder code in <A href="https://github.com/spidder-dev/components/blob/main/components/file_picker.py">components/file_picker.py</A>.
        </P>
      </Part>

      <Part id="mistakes" kind="build" title="Mistakes you will make">
        <div className="my-6">
          <ErrorTerminal
            errors={[
              { id: "file_value", label: "value= on a file input", file: "file_value.py", output: fileValue },
              { id: "cancel_prop", label: "Calling cancel, not passing it", file: "cancel_prop.py", output: cancelProp },
              { id: "fetch_progress", label: "Progress from fetch", file: "fetch_progress.py", output: fetchProgress },
            ]}
          />
        </div>
        <List>
          <li>
            <Strong>Setting a file input&apos;s value.</Strong> Only the person can choose its files. Keep the choice in
            state.
          </li>
          <li>
            <Strong>Calling <C>upload.cancel</C> instead of passing it.</Strong> With the brackets it runs while the page
            is built, not on the click. Leave them out: <C>on_click=upload.cancel</C>.
          </li>
          <li>
            <Strong>Asking <C>fetch</C> for progress.</Strong> Progress is for bodies going up, so only <C>post</C>,{" "}
            <C>put</C>, <C>patch</C> and <C>delete</C> have a fifth name.
          </li>
          <li>
            <Strong>Expecting <C>on_change</C> to give one file.</Strong> It always gives a list: take{" "}
            <C>files[0] if files else None</C>.
          </li>
          <li>
            <Strong>Trusting <C>accept=</C>.</Strong> It shapes the dialog, not what arrives: a drop, or &quot;All
            files&quot; in the dialog, gets past it. Check the type in your code, and again on the server.
          </li>
          <li>
            <Strong>Sending <C>None</C> in a form.</Strong> It arrives as the text <C>&quot;None&quot;</C>. Leave the
            key out, or wait until there is a value.
          </li>
        </List>
        <Callout kind="note" title="What isn't covered">
          One request carries the whole upload: no resuming a broken one, and no splitting a large file into pieces. Files
          are read only to be sent or previewed, so there is no reading a CSV&apos;s text in the browser. Folders
          can&apos;t be picked.
        </Callout>
      </Part>

      <Part id="check" kind="concept" title="Check yourself">
        <Quiz
          questions={[
            {
              question: "Someone picks one file in `input(type=\"file\", on_change=lambda chosen: ...)`. What is `chosen`?",
              options: [
                { text: "A dict with name, size and type" },
                { text: "A list holding one dict", correct: true },
                { text: "The file's name, as text" },
              ],
              explanation: "A file input always gives a list, even when only one file can be picked.",
            },
            {
              question: "What does `upload({\"album\": \"Holiday\", \"photos\": files})` send?",
              options: [
                { text: "JSON, with the files written out as dicts" },
                { text: "A multipart form: the album as text, and a photos field per file", correct: true },
                { text: "Only the first file's bytes" },
              ],
              explanation: "A dict holding a file, or a list of files, goes as multipart/form-data, which every Python web framework reads.",
            },
            {
              question: "An upload is cancelled halfway. Which is true?",
              options: [
                { text: "error holds \"cancelled\", and then= runs" },
                { text: "uploading is False, progress is 0, error is None, and then= doesn't run", correct: true },
                { text: "Nothing changes until the server answers" },
              ],
              explanation: "Cancelling isn't a failure: the values go back to how they were before the upload, and then= doesn't run.",
            },
            {
              question: "Why does a drop area's highlight not flicker as a drag crosses the text inside it?",
              options: [
                { text: "spidder runs on_dragenter and on_dragleave only when the drag crosses the area's own edge", correct: true },
                { text: "Browsers don't fire drag events for children" },
                { text: "The highlight is drawn with CSS, not state" },
              ],
              explanation: "Browsers fire enter and leave at every edge, children's included. spidder counts them, so your handlers run once each way.",
            },
          ]}
        />
      </Part>

      <Part id="recap" kind="concept" title="Recap">
        <Recap
          points={[
            <>
              <C>input(type=&quot;file&quot;, on_change=...)</C> gives a list of dicts: <C>name</C>, <C>size</C>,{" "}
              <C>type</C>, with the file itself kept behind them. <C>accept=</C>, <C>multiple=</C>, <C>capture=</C>; never{" "}
              <C>value=</C>.
            </>,
            <>
              <C>img(src=preview(file))</C> shows a picked file before it is sent, and spidder frees its address.
            </>,
            <>
              <C>upload(file)</C> sends the bytes; <C>upload({"{"}&quot;photos&quot;: files, ...{"}"})</C> sends a
              multipart form, other values as their <C>str()</C>.
            </>,
            <>
              A fifth name, <C>progress</C>, goes 0 to 100. <C>upload.cancel()</C> stops it, with no error and no{" "}
              <C>then=</C>.
            </>,
            <>
              <C>on_drop=lambda dropped: ...</C> takes dropped files; spidder stops the browser opening them, and runs{" "}
              <C>on_dragenter</C> and <C>on_dragleave</C> at the edge only.
            </>,
            <>
              <C>FilePicker</C> and <C>MultiFilePicker</C> from <C>spidder.ui</C> do it all, with type, size and count
              checks.
            </>,
          ]}
        />
      </Part>
    </ChapterLayout>
  );
}

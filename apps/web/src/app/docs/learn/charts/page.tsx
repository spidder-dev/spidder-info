import { CodeBlock } from "@/components/docs/CodeBlock";
import { LiveExample } from "@/components/docs/LiveExample";
import { A, C, Callout, H3, List, P, Step, Strong, Table } from "@/components/docs/prose";
import { ChapterLayout, Definition, Part, Recap } from "@/components/learn/ChapterLayout";
import { Quiz } from "@/components/learn/Quiz";
import { WireMap } from "@/components/learn/WireMap";
import { ErrorTerminal } from "@/components/sections/ErrorTerminal";
import { readError, readLearnDemo } from "@/lib/demos";
import { chapterHref } from "@/lib/learn";
import { chapterMetadata } from "@/lib/metadata";

export const metadata = chapterMetadata("charts");

export default async function Page() {
  const [reading, viewBox, camel, unknownAttr] = await Promise.all([
    readLearnDemo("reading"),
    readError("svg_viewbox"),
    readError("svg_camel"),
    readError("unknown_attr"),
  ]);

  return (
    <ChapterLayout
      slug="charts"
      learn={[
        "draw with SVG's shapes, from Python, in a component",
        "turn data into positions with a scale, worked out from state",
        "build a bar's outline as a path, and know which SVG names are written how",
        "make a chart people can read: quiet grid, few labels, color with words, a table view",
      ]}
    >
      <Callout kind="tip" title="Ready-made charts">
        <P>
          From spidder 0.21.0, <C>spidder.ui</C> has thirteen charts drawn this way, from{" "}
          <A href="/components/bar-chart">BarChart</A> and <A href="/components/line-chart">LineChart</A> to{" "}
          <A href="/components/heatmap">Heatmap</A> and <A href="/components/scatter-chart">ScatterChart</A>. Each
          comes with a table of its numbers, tooltips and arrow keys that read it. Use one when it fits. This chapter
          shows how they work, and how to draw a chart they don&apos;t have.
        </P>
      </Callout>
      <Part id="svg" kind="concept" title="SVG is elements too">
        <P>
          A chart is shapes at positions. SVG, the browser&apos;s format for drawings, describes them as elements:{" "}
          <C>&lt;rect&gt;</C>, <C>&lt;line&gt;</C>, <C>&lt;path&gt;</C>, <C>&lt;text&gt;</C>. So in spidder, a chart is a
          view like any other, and its shapes&apos; positions are attributes, live like any other. In{" "}
          <A href={chapterHref("javascript")}>Calling JavaScript</A> a chart was drawn by a JavaScript function. From
          spidder 0.19.0, you can draw it in Python:
        </P>
        <CodeBlock
          lang="python"
          code={`svg(
    rect(x=10, y=20, width=30, height=60, rx=4, className="fill-red-500"),
    line(x1=0, x2=100, y1=80, y2=80, stroke_dasharray="4 4", className="stroke-white/60"),
    text("goal", x=104, y=84, className="fill-zinc-300 text-[11px]"),
    view_box="0 0 140 100",
    role="img",
    aria_label="One bar, below the goal",
)`}
        />
        <Definition term="viewBox">
          The drawing&apos;s own coordinates. <C>view_box=&quot;0 0 420 220&quot;</C> says the drawing is 420 units wide
          and 220 high, whatever size it is shown at: the browser scales it to fit its box. In SVG, <C>y</C> grows{" "}
          <Strong>downwards</Strong>, so a taller bar has a smaller <C>y</C>.
        </Definition>
        <Table
          head={["Element", "Draws"]}
          rows={[
            [<><C key="a">svg</C>, <C key="b">g</C></>, "The drawing, and a group within it"],
            [<><C key="a">rect</C>, <C key="b">circle</C>, <C key="c">ellipse</C></>, "Boxes, rounded with rx, and round shapes"],
            [<><C key="a">line</C>, <C key="b">polyline</C>, <C key="c">polygon</C></>, <>Straight lines, through <C key="a">points=&quot;0,40 25,12 50,30&quot;</C></>],
            [<C key="a">path</C>, <>Any outline, from a string of commands in <C key="a">d=</C></>],
            [<><C key="a">text</C>, <C key="b">tspan</C></>, "Words in the drawing"],
            [<C key="a">title</C>, "A shape's name, which the browser shows as a tooltip and screen readers read"],
            [<><C key="a">defs</C>, <C key="b">linear_gradient</C>, <C key="c">radial_gradient</C>, <C key="d">stop</C>, <C key="e">clip_path</C></>, "Gradients and clipping, defined once and referred to by id"],
          ]}
        />
        <H3>How SVG names are written</H3>
        <P>
          SVG&apos;s own names mix dashes and camel case, and Python names can have neither dashes nor, by convention,
          capitals. So you write them in snake case, and spidder writes each as SVG spells it:
        </P>
        <Table
          head={["You write", "SVG gets"]}
          rows={[
            [<C key="a">stroke_width=2</C>, <C key="a">stroke-width=&quot;2&quot;</C>],
            [<><C key="a">stroke_dasharray</C>, <C key="b">text_anchor</C>, <C key="c">stroke_linejoin</C></>, "the same with dashes"],
            [<C key="a">view_box</C>, <C key="a">viewBox</C>],
            [<><C key="a">preserve_aspect_ratio</C>, <C key="b">gradient_units</C>, <C key="c">gradient_transform</C>, <C key="d">path_length</C></>, "camel case, as SVG writes them"],
            [<><C key="a">linear_gradient(...)</C>, <C key="b">clip_path(...)</C></>, <><C key="a">&lt;linearGradient&gt;</C>, <C key="b">&lt;clipPath&gt;</C></>],
          ]}
        />
        <P>
          Attributes take numbers: <C>x=10</C> and <C>x=&quot;10&quot;</C> write the same. Elements are made in the SVG
          namespace, and <C>className</C> sets the <C>class</C> attribute, so Tailwind&apos;s <C>fill-</C> and{" "}
          <C>stroke-</C> classes work.
        </P>
      </Part>

      <Part id="scales" kind="concept" title="Scales: from data to drawing">
        <P>
          A value of 45 minutes isn&apos;t a position. A <Strong>scale</Strong> turns it into one: a function from the
          data&apos;s range to the drawing&apos;s. For bars, 0 minutes goes at the baseline and the axis&apos;s top value
          at the top of the plot:
        </P>
        <CodeBlock
          lang="python"
          code={`top = nice_top(max(max(minutes), goal))     # 60: a round number above the largest value
plot_height = HEIGHT - TOP - BOTTOM

def y(value):
    return round(HEIGHT - BOTTOM - value / top * plot_height, 1)`}
        />
        <Definition term="Scale">
          A function from a data value to a position. Here <C>y(0)</C> is the baseline, 196, and <C>y(60)</C> the top of
          the plot, 12. <C>y(30)</C> is halfway, 104.
        </Definition>
        <P>
          <C>top</C> is a computed value, and <C>y</C> is a function of the component&apos;s own (see{" "}
          <A href={chapterHref("step-by-step")}>step by step</A>), so every attribute that calls <C>y</C> is wired to{" "}
          <C>top</C>. Pick a goal above every day&apos;s value and <C>top</C> grows: the grid, the bars and the goal line
          all move to the new scale, and nothing else is written.
        </P>
        <H3>A bar is a path</H3>
        <P>
          A <C>rect</C> with <C>rx</C> rounds all four corners. A bar reads better rounded at its value and square on its
          baseline, so the demo draws its outline as a <C>path</C>:
        </P>
        <CodeBlock
          lang="python"
          code={`def bar_path(x, y_top, y_base):
    r = min(RADIUS, (y_base - y_top) / 2)
    return (
        f"M{x:.1f},{y_base:.1f} V{y_top + r:.1f} Q{x:.1f},{y_top:.1f} {x + r:.1f},{y_top:.1f} "
        f"H{x + BAR - r:.1f} Q{x + BAR:.1f},{y_top:.1f} {x + BAR:.1f},{y_top + r:.1f} V{y_base:.1f} Z"
    )`}
        />
        <P>
          <C>M</C> moves to the bottom-left corner, <C>V</C> draws up, <C>Q</C> curves round a corner, <C>H</C> draws
          across, and <C>Z</C> closes the shape. It is an f-string like any other, run in a helper. A line chart is the
          same idea with a <C>polyline</C>:
        </P>
        <CodeBlock
          lang="python"
          code={`polyline(points=" ".join([f"{x(i)},{y(v)}" for i, v in enumerate(values)]), fill="none", stroke_width=2)
[circle(cx=x(i), cy=y(v), r=4, key=str(i)) for i, v in enumerate(values)]`}
        />
      </Part>

      <Part id="readable" kind="concept" title="A chart people can read">
        <P>Drawing the shapes is the easy part. These choices are what make the demo&apos;s chart easy to read:</P>
        <Table
          head={["Choice", "Why"]}
          rows={[
            ["A quiet grid: thin, faint lines and small grey numbers", "The data is the bars. The grid only helps you read them."],
            ["Thin bars, rounded at their value, square on the baseline", "The end that means something is the one that stands out."],
            ["One label on the chart, on the best day", "A number on every bar is noise. The tooltip and the table give the rest."],
            ["The goal line named in its own margin", "A dashed line with no name is a puzzle. In the margin, its label can't land on a bar."],
            ["Two colors, and the same fact in words", <>Red means the goal was met. The sentence below and the table say so too, so no one needs to tell red from grey.</>],
            [<><C key="a">role=&quot;img&quot;</C> and an <C key="b">aria_label</C> that sums it up</>, "A screen reader reads one sentence, not 30 shapes."],
            [<>A <C key="a">title</C> on each bar</>, "Its exact value, on hover, and for screen readers."],
            ["A table, a click away", "For anyone who wants the numbers, or can't see the chart."],
          ]}
        />
        <Callout kind="tip" title="One axis per chart">
          Two measures with different units, such as minutes and pages, need two charts, not one chart with a second
          scale on the right. A second axis makes any two lines look related.
        </Callout>
      </Part>

      <Part id="build" kind="build" title="Build a reading chart">
        <Step n={1} title="Write it">
          <CodeBlock lang="python" title="reading.py" code={reading.python} />
          <List>
            <li>
              The constants are the drawing&apos;s layout, in viewBox units: its size, the margins for the axis labels
              and the goal&apos;s name, and the bar&apos;s width.
            </li>
            <li>
              <C>minutes</C>, <C>top</C> and <C>ticks</C> are computed from the week and the goal. <C>y</C> and{" "}
              <C>x</C> are the scales.
            </li>
            <li>
              Each part of the drawing is its own group, <C>g</C>: the grid, the bars, the best day&apos;s label, the
              goal and the day names. Later elements are drawn on top of earlier ones, so the goal line crosses the bars.
            </li>
            <li>
              The bars are a keyed list, and a day with 0 minutes has no bar: the comprehension&apos;s <C>if m &gt; 0</C>{" "}
              leaves it out.
            </li>
          </List>
        </Step>
        <Step n={2} title="Run it">
          <P>
            Drag the goal: the dashed line moves, bars turn red or grey as they pass it, and the sentence below counts
            them. Take the goal to 60 and back: the axis keeps its top of 60. Switch to Two weeks ago, and the
            axis&apos;s top drops to 45. Tab to Show the numbers to read the same data as a table.
          </P>
          <LiveExample src="/live/learn/reading.js" exportName="ReadingChart" title="reading.py, compiled and running" />
        </Step>
        <Step n={3} title="Read its wires">
          <WireMap explain={reading.explain} />
          <P>
            <C>goal</C> is wired to each bar&apos;s class, the goal line&apos;s <C>y1</C> and <C>y2</C>, and the text
            that names it, but not to the bars&apos; <C>d</C>: a bar&apos;s height depends on <C>top</C>. When a new goal
            leaves <C>top</C> as it was, the bars&apos; outlines are not written at all.
          </P>
        </Step>
      </Part>

      <Part id="mistakes" kind="build" title="Mistakes you will make">
        <div className="my-6">
          <ErrorTerminal
            errors={[
              { id: "svg_viewbox", label: "viewBox, as SVG writes it", file: "svg_viewbox.py", output: viewBox },
              { id: "svg_camel", label: "strokeWidth in camel case", file: "svg_camel.py", output: camel },
              { id: "unknown_attr", label: "A misspelled attribute", file: "unknown_attr.py", output: unknownAttr },
            ]}
          />
        </div>
        <List>
          <li>
            <Strong>Names as SVG writes them.</Strong> Write <C>view_box</C> and <C>stroke_width</C>: spidder spells each
            as SVG does.
          </li>
          <li>
            <Strong>y the wrong way up.</Strong> SVG&apos;s <C>y</C> grows downwards. A scale written{" "}
            <C>value / top * plot_height</C> draws taller bars lower; subtract it from the baseline.
          </li>
          <li>
            <Strong>No viewBox.</Strong> Without one, the drawing&apos;s units are pixels, and it won&apos;t shrink on a
            narrow screen.
          </li>
          <li>
            <Strong>A chart that is only color.</Strong> Say the same thing in words or a table, for color-blind readers
            and screen readers.
          </li>
        </List>
      </Part>

      <Part id="check" kind="concept" title="Check yourself">
        <Quiz
          questions={[
            {
              question: "In `view_box=\"0 0 420 220\"`, a bar's top has a smaller `y` than another's. Which bar is taller?",
              options: [
                { text: "The one with the smaller y", correct: true },
                { text: "The one with the larger y" },
              ],
              explanation: "SVG's y grows downwards, so a top nearer 0 is higher up the drawing.",
            },
            {
              question: "You move the goal from 30 to 35, and the axis's top stays 60. Are the bars' outlines written?",
              options: [
                { text: "Yes, every bar's d" },
                { text: "No: d depends on top, which came out the same", correct: true },
              ],
              explanation: "Each bar's d reads top through y(). An equal top wakes nothing; only the bars' classes and the goal line change.",
            },
            {
              question: "How do you write SVG's `stroke-width` in spidder?",
              options: [
                { text: "strokeWidth=2" },
                { text: "stroke_width=2", correct: true },
                { text: "style=\"stroke-width: 2\" only" },
              ],
              explanation: "Snake case: spidder writes stroke-width. Camel case is an error that names the attribute.",
            },
          ]}
        />
      </Part>

      <Part id="recap" kind="concept" title="Recap">
        <Recap
          points={[
            <>SVG&apos;s shapes are elements in spidder: <C>svg</C>, <C>g</C>, <C>rect</C>, <C>line</C>, <C>path</C>, <C>text</C> and the rest.</>,
            <>A scale turns a value into a position. Written as a function of the component, every attribute that uses it is wired to what it reads.</>,
            <>Names are snake case: <C>view_box</C>, <C>stroke_width</C>. Attributes take numbers.</>,
            <>A readable chart has a quiet grid, few labels, its meaning in words as well as color, and a table for the numbers.</>,
          ]}
        />
      </Part>
    </ChapterLayout>
  );
}

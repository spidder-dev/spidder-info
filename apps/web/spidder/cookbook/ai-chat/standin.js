// The live preview's stand-in for server.py: the same few answers, sent a word at a time.
const ANSWERS = {
  sky: "Sunlight is a mix of colours. As it passes through the air, tiny molecules scatter the blue part of it far more than the red.\n\nSo blue light reaches your eyes from every direction, and the whole sky looks blue.",
  silk: "A spider keeps its silk as a liquid, in glands inside its body. It pulls the liquid out through small spouts called spinnerets, and the pulling turns it into a solid thread.\n\nMany spiders have several glands, each for a different kind of silk.",
  haiku: "Indented with care,\na quiet snake sheds its bugs:\nall the tests are green.",
};
const OTHER =
  "I'm a stand-in, not a real AI, so I only know about the sky, spider silk and one haiku.\n\nConnect a model on your server, and its answers appear here in the same way.";

standIn((method, path, body) => {
  if (path !== "/api/chat") return [404, { detail: "Not Found" }];
  if (method !== "POST") return [405, { detail: "Method Not Allowed" }];
  const asked = body.messages[body.messages.length - 1].content.toLowerCase();
  const word = Object.keys(ANSWERS).find((w) => asked.includes(w));
  const text = word ? ANSWERS[word] : OTHER;
  return [200, inPieces(text.split(/(?<= )/), 60), { "Content-Type": "text/plain; charset=utf-8" }];
});

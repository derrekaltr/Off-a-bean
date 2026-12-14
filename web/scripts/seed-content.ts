/**
 * Seed Mikaela's 12-week content calendar (idempotent: skips if rows exist).
 * Voice: warm, aspirational, cinematic; bilingual ES/EN; "tiempo al tiempo"
 * as the throughline; Argentine café culture as the authentic coffee bridge;
 * curious-beginner POV (never coffee-expert or hustle-bro).
 * Run: npx tsx --env-file=.env.local scripts/seed-content.ts
 */
import { db } from "../src/db";
import { contentItems } from "../src/db/schema";

type Row = [week: number, platform: string, hook: string, concept: string];

const PLAN: Row[] = [
  // ----- Month 1 · The Decision & The Hunt -----
  [1, "reel", "“Tengo algo que contarles… I’m opening a coffee shop in Miami 🤎”",
    "Soft cinematic announcement: Miami golden-hour b-roll, her journaling at a café, Spanish voiceover with English subtitles. No hype — quiet certainty."],
  [1, "story", "Q&A box: “Why coffee? Why now?”",
    "Answer the best questions in short voice-note stories, mixing Spanish and English. Pin the best to a Highlight called ‘El Café’."],
  [1, "tiktok", "POV: you decide to build something of your own at 24",
    "Montage over a quiet trending audio — walking Wynwood, espresso being pulled, notebook pages. Caption: “tiempo al tiempo ☕️”."],
  [1, "post", "Carousel: “Page one.”",
    "Film-grain carousel: the notebook, a cortado, Miami light, her silhouette in an empty doorway. One-line caption in Spanish."],
  [2, "reel", "“In Buenos Aires, coffee is a love language. I’m bringing that to Miami.”",
    "The authenticity anchor: mate on the balcony, medialunas, memories of porteño cafés — cut to Miami streets. Her WHY, in her own culture."],
  [2, "series", "Space Hunt — ep. 1 (Wynwood)",
    "Cinematic walkthroughs of real spaces from the Site Hunt tab, her honest first reactions. Rate the light, the bones, the feeling — not the cap rate."],
  [2, "story", "Poll: Wynwood 🎨 or Edgewater 🌊?",
    "Real decision the partners are weighing. Share the results the next day and what the team thinks — audience becomes part of the choice."],
  [2, "tiktok", "Rating Miami retail spaces like apartments",
    "Gentle, aesthetic version of the apartment-tour trend. “This one has no grease trap… apparently that matters? Panda says that matters.”"],
  [3, "reel", "“Meet the team building this with me”",
    "Warm intros as narrator: Panda the coffee genius, Steph who runs everything, Derrek the connector of Miami. Ends on the four of them laughing."],
  [3, "tiktok", "Barista School ep. 1 — “I know nothing about espresso. Panda is teaching me.”",
    "Curious-beginner series launch. She mispronounces things, asks the questions everyone is scared to ask. Endearing, not expert."],
  [3, "story", "BTS: first partner meeting + name-idea voting stickers",
    "Phone-raw exception: whiteboard, cafecitos, sticker votes on (decoy) name ideas. Seeds the brand-reveal arc for week 8."],
  [3, "post", "Carousel: “The four of us + a dream”",
    "Editorial group shots on location in Wynwood. Caption bilingual, one warm line each about what every partner brings."],
  [4, "reel", "“We found it. I think this is the one. 🤎”",
    "Cliffhanger walkthrough of the favorite space — face-first reactions, no address reveal. End card: “tiempo al tiempo…”"],
  [4, "story", "Voice-note nerves: “Should we do it?”",
    "Countdown sticker to ‘the decision’. Real vulnerability, short — this is the episode the audience roots for."],
  [4, "tiktok", "Things nobody tells you about leasing your first shop (I’m learning in real time)",
    "Soft-education beginner POV: LOIs, ‘NNN?? ’, why lawyers read leases. Zero spreadsheet energy — just honest discovery."],
  [4, "series", "Space Hunt — ep. 2 (the decision)",
    "The tour that ends the hunt. Intercut partner debate; close on signing the LOI envelope. Cliffhanger into Month 2."],

  // ----- Month 2 · Money, Paper & Taste -----
  [5, "reel", "“Signing day. Es hoy. 🥹”",
    "The lease signature, keys in palm, first time unlocking the door alone. Spanish VO about patience paying off. Emotional peak of the month."],
  [5, "story", "First walkthrough of OUR empty space",
    "Raw phone footage exception — echoey room, her narrating where the bar will go, where the plants will hang."],
  [5, "post", "Carousel: “Before. Remember this floor.”",
    "Dusty empty-space film shots that will pay off huge at opening. Caption: “guarden esta foto.”"],
  [5, "tiktok", "What signing my first commercial lease at 24 taught me",
    "Three honest lessons, no numbers flexing, over walking-through-the-space footage."],
  [6, "reel", "“Designing a little corner of Buenos Aires in Miami”",
    "Moodboard reel: terrazzo, warm wood, checkered floors, porteño café references vs Miami light. Styling is her lane — let her art-direct on camera."],
  [6, "story", "Moodboard polls: A or B",
    "Tiles, paint, chairs, cups — audience designs the shop with her, two options at a time. Save results to a ‘La Estética’ Highlight."],
  [6, "tiktok", "Permit era 🫠 (the part nobody posts)",
    "Gentle-humor montage: waiting rooms, stamped papers, cafecito refills between county offices. Caption: “tiempo al tiempo, literal.”"],
  [6, "series", "Barista School ep. 2 — milk steaming fails",
    "Latte-art fail compilation with Panda coaching. Ends with one accidental perfect heart. Extremely shareable."],
  [7, "reel", "“Blind tasting day: choosing OUR coffee”",
    "Cupping with local roasters, eyes closed, honest faces. Panda explains, she reacts. Ends with ‘we chose… you’ll taste it soon.’"],
  [7, "story", "Taste-test stickers: which roast?",
    "Slider + this-or-that stickers on the two finalist roasts. The audience votes on what the city will drink."],
  [7, "tiktok", "Calling mamá in Buenos Aires to tell her about the shop",
    "Bilingual phone-call clip, subtitled. Family pride, a little teasing. Emotional range the algorithm loves — fully hers."],
  [7, "post", "Carousel: “Tasting day ☕️🤎”",
    "Film-grain shots: cupping spoons, stained notes, Panda mid-slurp, her laughing. Short Spanish caption."],
  [8, "reel", "Brand arc pt. 1 — “Naming it was the hardest part”",
    "Storytelling reel: crumpled rejected names, partner arguments (playful), the moment it clicked. Don’t reveal yet."],
  [8, "story", "Logo A/B voting",
    "Two logo directions, 24-hour vote, results shared with designer reaction. Audience co-owns the brand."],
  [8, "tiktok", "Designing merch before the walls are painted (priorities ☕️)",
    "Soft humor: tote and cup mockups held up inside the raw construction space."],
  [8, "reel", "Brand arc pt. 2 — “Say hola to Off a Bean 🤎”",
    "The reveal: logo animation, sign mockup on the facade, her saying the name out loud for the first time. Month-2 finale."],

  // ----- Month 3 · The Build -----
  [9, "reel", "“Demo day. It gets worse before it gets beautiful.”",
    "Sledgehammer in a sundress-and-hard-hat moment, cinematic dust in the light. Before-state footage pays off the Week 5 carousel."],
  [9, "series", "Build Diaries ep. 1",
    "Weekly 60-second check-in format: what changed, what went wrong, one small win. Same framing spot every week so progress is visceral."],
  [9, "story", "Hard-hat fit checks",
    "Fashion x construction — fully her lane. Recurring bit every site visit."],
  [9, "tiktok", "Week 1 of the build in 15 seconds",
    "Locked-off timelapse + trending audio. Repost-bait for build/renovation TikTok."],
  [10, "reel", "“She’s here. 🖤” — the espresso machine arrives",
    "Treat the La Marzocco like a luxury unboxing: crate opening, chrome reveal, first power-on glow. Panda near tears."],
  [10, "tiktok", "Barista School ep. 3 — my first shot on OUR machine",
    "Full-circle from ep. 1: she pulls a real shot on their own machine. Honest rating from Panda."],
  [10, "story", "“First drink I should master?” poll",
    "Cortado vs cappuccino vs café con leche. Winner becomes her signature to perfect before opening."],
  [10, "series", "Build Diaries ep. 2",
    "Counters in, light fixtures up. The space starts looking like the Week 6 moodboard — split-screen them."],
  [11, "reel", "“Our signature drink has a little Buenos Aires in it”",
    "Menu R&D: dulce de leche cortado development, taste iterations, the face when it’s finally right. Name it something bilingual."],
  [11, "tiktok", "Strangers in Wynwood try our secret menu",
    "Street taste-test with the murals as backdrop — first public reactions, invite them to opening."],
  [11, "story", "Menu naming polls (bilingual)",
    "Vote on drink names in Spanish vs English. ‘El Panda’ obviously makes the menu."],
  [11, "post", "Carousel: “The menu is alive”",
    "Aesthetic flat-lays: handwritten menu drafts, test drinks on travertine, dulce de leche jars."],
  [12, "reel", "“We hired our first baristas. This is really happening.”",
    "Tryout montage, welcome hugs, aprons with the logo. The team that will pour the city’s cafecitos."],
  [12, "story", "Countdown: friends & family night",
    "Countdown sticker, invite-list teases, last-coat-of-paint stories. DM keyword for opening-week updates."],
  [12, "reel", "“Primer cafecito. The first pour in our shop. 🤎”",
    "Near-finale: lights on at dawn, first espresso in the finished space, quiet Spanish VO — ‘tiempo al tiempo’. The whole arc in 45 seconds."],
  [12, "tiktok", "3 months ago this was a dream. We open next month.",
    "Recap montage from announcement to first pour. Cliffhanger into the opening-month arc (next calendar)."],
];

async function main() {
  const existing = await db.select().from(contentItems);
  if (existing.length > 0) {
    console.log(`content_items already has ${existing.length} rows, skipping`);
    return;
  }
  await db.insert(contentItems).values(
    PLAN.map(([week, platform, hook, concept], i) => ({
      week, platform, hook, concept, sort: i,
    })),
  );
  console.log(`seeded ${PLAN.length} content items`);
}

main().then(() => process.exit(0));

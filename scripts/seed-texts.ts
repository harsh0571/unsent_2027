import { config as loadEnv } from "dotenv";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import type { PulseCardData, TextTag } from "../src/lib/types";

loadEnv({ path: path.join(process.cwd(), ".env.local") });
loadEnv({ path: path.join(process.cwd(), ".env") });

interface SeedText {
  client_id: string;
  recipient: string;
  body: string;
  city: string;
  tag: TextTag;
  likes: number;
  dislikes: number;
  hoursAgo: number;
}

const SEED_TEXTS: SeedText[] = [
  // Family & hostel / away from home (7)
  {
    client_id: "11111111-2027-4000-8000-000000000001",
    recipient: "Mom",
    body: "Yes I ate dinner. Actually it was half a packet of Maggi and chai at 11pm, but your voice gets worried so I lie every single Sunday.",
    city: "Kota",
    tag: "family",
    likes: 412,
    dislikes: 18,
    hoursAgo: 0.4,
  },
  {
    client_id: "11111111-2027-4000-8000-000000000002",
    recipient: "Papa",
    body: "You never say you're proud out loud, you just transfer ₹2000 when my train is delayed and ask if the phone battery is charged. I noticed.",
    city: "Bengaluru",
    tag: "family",
    likes: 589,
    dislikes: 9,
    hoursAgo: 0.9,
  },
  {
    client_id: "11111111-2027-4000-8000-000000000003",
    recipient: "Hostel Room 304",
    body: "I complained about the cold geyser and loud corridor for three years and now my quiet PG room feels unbearably empty on New Year's Eve.",
    city: "Manipal",
    tag: "family",
    likes: 327,
    dislikes: 11,
    hoursAgo: 1.5,
  },
  {
    client_id: "11111111-2027-4000-8000-000000000004",
    recipient: "Little Sister",
    body: "Stop calling me mature. I still hide your school drawing in my laptop sleeve before every tough interview so it feels like home came with me.",
    city: "Hyderabad",
    tag: "family",
    likes: 478,
    dislikes: 6,
    hoursAgo: 2.1,
  },
  {
    client_id: "11111111-2027-4000-8000-000000000005",
    recipient: "Nani",
    body: "Nobody else makes adrak chai that actually fixes a bad week. Going to spend one real weekend with you before 2027 forgets how to slow down.",
    city: "Lucknow",
    tag: "family",
    likes: 364,
    dislikes: 4,
    hoursAgo: 3.0,
  },
  {
    client_id: "11111111-2027-4000-8000-000000000006",
    recipient: "My Parents",
    body: "Moving cities wasn't me running away from you. I just needed to fail quietly once without watching your faces panic for me.",
    city: "Mumbai",
    tag: "family",
    likes: 296,
    dislikes: 14,
    hoursAgo: 4.2,
  },
  {
    client_id: "11111111-2027-4000-8000-000000000007",
    recipient: "Dad's Old Scooter",
    body: "Still remember standing in the front space holding the mirror while he rode through monsoon traffic. I wish rent came with that kind of calm.",
    city: "Nagpur",
    tag: "family",
    likes: 241,
    dislikes: 7,
    hoursAgo: 5.5,
  },

  // Career / ghosted by HR (7)
  {
    client_id: "11111111-2027-4000-8000-000000000008",
    recipient: "HR Who Ghosted Me",
    body: "You said 'we'll circle back early next week' in August after four rounds and a take-home assignment. Hope your next Uber cancels at 99%.",
    city: "Gurugram",
    tag: "career",
    likes: 643,
    dislikes: 22,
    hoursAgo: 0.7,
  },
  {
    client_id: "11111111-2027-4000-8000-000000000009",
    recipient: "My Manager",
    body: "Putting 'quick sync' on my calendar at 6:45pm on a Friday is genuinely psychological warfare and I am muting Slack the second midnight hits.",
    city: "Bengaluru",
    tag: "career",
    likes: 518,
    dislikes: 31,
    hoursAgo: 1.8,
  },
  {
    client_id: "11111111-2027-4000-8000-000000000010",
    recipient: "Placement Cell",
    body: "Half the batch got anxiety disorders before they got offer letters. Sending everyone who didn't crack Day 1 a very real hug tonight.",
    city: "Roorkee",
    tag: "career",
    likes: 389,
    dislikes: 12,
    hoursAgo: 2.6,
  },
  {
    client_id: "11111111-2027-4000-8000-000000000011",
    recipient: "Recruiter on LinkedIn",
    body: "No, 14 LPA 'with huge learning curve and equity in stealth mode' does not pay my Indiranagar deposit. Please stop calling it 'competitive'.",
    city: "Bengaluru",
    tag: "career",
    likes: 472,
    dislikes: 19,
    hoursAgo: 3.4,
  },
  {
    client_id: "11111111-2027-4000-8000-000000000012",
    recipient: "The Client",
    body: "Your 'minor tweak' just rewrote the entire dashboard at 10pm. I smiled on Zoom and aged four fiscal quarters off-camera.",
    city: "Remote",
    tag: "career",
    likes: 334,
    dislikes: 15,
    hoursAgo: 4.8,
  },
  {
    client_id: "11111111-2027-4000-8000-000000000013",
    recipient: "My Notice Period Self",
    body: "Two months ago I was scared quitting would ruin my resume. Turns out staying was just ruining my personality. Best decision of 2026.",
    city: "Pune",
    tag: "career",
    likes: 405,
    dislikes: 10,
    hoursAgo: 6.1,
  },
  {
    client_id: "11111111-2027-4000-8000-000000000014",
    recipient: "Rejection Email #47",
    body: "'We regret to inform you' hit harder at 2am in a dark PG room than anyone knows, yet somehow I'm still updating the portfolio tonight.",
    city: "Noida",
    tag: "career",
    likes: 358,
    dislikes: 8,
    hoursAgo: 7.3,
  },

  // Heartbreak / exes (7)
  {
    client_id: "11111111-2027-4000-8000-000000000015",
    recipient: "My Ex",
    body: "I stopped checking your last seen in November, which honestly feels like a bigger win than anything I put on my LinkedIn this year.",
    city: "Delhi",
    tag: "heartbreak",
    likes: 531,
    dislikes: 27,
    hoursAgo: 1.1,
  },
  {
    client_id: "11111111-2027-4000-8000-000000000016",
    recipient: "The Almost",
    body: "Worst part is we never even had a real fight. We just got busy, stopped calling, and turned into two people watching each other's stories quietly.",
    city: "Mumbai",
    tag: "heartbreak",
    likes: 612,
    dislikes: 13,
    hoursAgo: 1.9,
  },
  {
    client_id: "11111111-2027-4000-8000-000000000017",
    recipient: "Person From October",
    body: "I kept your hoodie on the back of my chair for six weeks because washing it felt too final. Folding it tonight and finally letting go.",
    city: "Pune",
    tag: "heartbreak",
    likes: 344,
    dislikes: 21,
    hoursAgo: 2.9,
  },
  {
    client_id: "11111111-2027-4000-8000-000000000018",
    recipient: "You Know Who",
    body: "You didn't break my heart, you just made me doubt whether I was asking for too much when I literally just wanted a text back before sleep.",
    city: "Chennai",
    tag: "heartbreak",
    likes: 493,
    dislikes: 16,
    hoursAgo: 3.9,
  },
  {
    client_id: "11111111-2027-4000-8000-000000000019",
    recipient: "My Old Situationship",
    body: "Happy New Year to the guy who said 'I'm just not looking for labels right now' and got engaged eight months later. Zero hate, pure comedy.",
    city: "Jaipur",
    tag: "heartbreak",
    likes: 467,
    dislikes: 29,
    hoursAgo: 5.0,
  },
  {
    client_id: "11111111-2027-4000-8000-000000000020",
    recipient: "Marine Drive 2am",
    body: "Still hear one specific song whenever I pass the sea face and have to act like the wind just blew dust in my eyes.",
    city: "Mumbai",
    tag: "heartbreak",
    likes: 318,
    dislikes: 9,
    hoursAgo: 6.6,
  },
  {
    client_id: "11111111-2027-4000-8000-000000000021",
    recipient: "The Reply I Deleted",
    body: "I typed 'I miss us' four separate times today and deleted all four. Leaving the streak intact is my only gift to 2027 me.",
    city: "Kolkata",
    tag: "heartbreak",
    likes: 392,
    dislikes: 11,
    hoursAgo: 8.1,
  },

  // Funny NYE chaos (7)
  {
    client_id: "11111111-2027-4000-8000-000000000022",
    recipient: "Goa Group Chat",
    body: "We planned this trip in April, fought over a villa in October, and somehow ended up ordering biryani on someone's terrace with a Bluetooth speaker at 12%.",
    city: "Hyderabad",
    tag: "chaos",
    likes: 574,
    dislikes: 14,
    hoursAgo: 0.6,
  },
  {
    client_id: "11111111-2027-4000-8000-000000000023",
    recipient: "Swiggy Rider Tonight",
    body: "Brother if you survive Koramangala traffic to bring me gulab jamun before 11:59, you are personally invited to my imaginary wedding.",
    city: "Bengaluru",
    tag: "chaos",
    likes: 486,
    dislikes: 17,
    hoursAgo: 1.4,
  },
  {
    client_id: "11111111-2027-4000-8000-000000000024",
    recipient: "My Gym Membership",
    body: "I paid you ₹14,000 in January to watch you collect dust from my bedroom. Thank you for teaching me about sunk cost fallacy.",
    city: "Chandigarh",
    tag: "chaos",
    likes: 439,
    dislikes: 12,
    hoursAgo: 2.3,
  },
  {
    client_id: "11111111-2027-4000-8000-000000000025",
    recipient: "Society Uncle",
    body: "No I will not tell you my 'package' or marriage timeline in the lift on December 31st. Let me hold my paneer tikka in peace.",
    city: "Ahmedabad",
    tag: "chaos",
    likes: 522,
    dislikes: 20,
    hoursAgo: 3.2,
  },
  {
    client_id: "11111111-2027-4000-8000-000000000026",
    recipient: "My Flatmate",
    body: "I definitely know you ate the leftover brownie from the top shelf. I'm waiting for midnight to forgive you, not to forget.",
    city: "Pune",
    tag: "chaos",
    likes: 295,
    dislikes: 25,
    hoursAgo: 4.5,
  },
  {
    client_id: "11111111-2027-4000-8000-000000000027",
    recipient: "Auto Driver Bhaiya",
    body: "You charged me 3x surge, drifted through two potholes, played 2008 Kumar Sanu at max volume, and honestly cured my entire mood.",
    city: "Indore",
    tag: "chaos",
    likes: 376,
    dislikes: 10,
    hoursAgo: 5.9,
  },
  {
    client_id: "11111111-2027-4000-8000-000000000028",
    recipient: "2027 Resolutions Doc",
    body: "Just renamed '2026_goals_final_v2.md' to '2027_for_real_this_time.md'. Nobody tell my therapist I'm recycling the exact same bullet points.",
    city: "Remote",
    tag: "chaos",
    likes: 418,
    dislikes: 11,
    hoursAgo: 7.0,
  },

  // Late-night reflections & confessions (7)
  {
    client_id: "11111111-2027-4000-8000-000000000029",
    recipient: "2026 Me",
    body: "You kept it together during three months nobody else even noticed were falling apart. Proud of you for staying kind instead of turning bitter.",
    city: "Kochi",
    tag: "midnight",
    likes: 628,
    dislikes: 5,
    hoursAgo: 0.3,
  },
  {
    client_id: "11111111-2027-4000-8000-000000000030",
    recipient: "The Friend I Drifted From",
    body: "Nothing bad happened between us, we just ran out of free evenings. If you read this, coffee is still on me anytime in 2027.",
    city: "Kolkata",
    tag: "midnight",
    likes: 447,
    dislikes: 7,
    hoursAgo: 1.7,
  },
  {
    client_id: "11111111-2027-4000-8000-000000000031",
    recipient: "Midnight Train Window",
    body: "Sometimes the nicest version of peace is earphones in, charging cable barely reaching the seat, and nobody expecting you to reply.",
    city: "Bhopal",
    tag: "midnight",
    likes: 369,
    dislikes: 6,
    hoursAgo: 2.8,
  },
  {
    client_id: "11111111-2027-4000-8000-000000000032",
    recipient: "Everyone Still Awake",
    body: "You don't need a dramatic midnight glow-up. Surviving a heavy year with your sense of humor intact is already a win.",
    city: "Remote",
    tag: "midnight",
    likes: 554,
    dislikes: 4,
    hoursAgo: 4.0,
  },
  {
    client_id: "11111111-2027-4000-8000-000000000033",
    recipient: "My Younger Self",
    body: "We didn't end up in the exact room we sketched at 19, but I think you'd like the playlist and the people who actually stayed.",
    city: "Jaipur",
    tag: "confession",
    likes: 421,
    dislikes: 5,
    hoursAgo: 5.3,
  },
  {
    client_id: "11111111-2027-4000-8000-000000000034",
    recipient: "The Stranger On Metro",
    body: "You handed me a tissue in the Yellow Line without saying a word when I couldn't stop crying in September. I still remember that.",
    city: "Delhi",
    tag: "confession",
    likes: 598,
    dislikes: 3,
    hoursAgo: 6.4,
  },
  {
    client_id: "11111111-2027-4000-8000-000000000035",
    recipient: "Next Year",
    body: "Please be a little gentler with the quiet ones who always check on everyone else first and forget to ask for help themselves.",
    city: "Dehradun",
    tag: "midnight",
    likes: 506,
    dislikes: 4,
    hoursAgo: 7.8,
  },
];

const SEED_PULSES: Array<PulseCardData & { hoursAgo: number }> = [
  {
    id: "22222222-2027-4000-8000-000000000001",
    headline: "Everyone is calling their mom… in their drafts",
    summary:
      "Tonight's feed feels like a thousand lit hostel windows and quiet PG balconies. People aren't chasing loud parties—they're mostly grateful for quiet love and done getting ghosted.",
    mood_breakdown: [
      { label: "Missing Home", pct: 34 },
      { label: "Done With Work", pct: 26 },
      { label: "Quiet Closure", pct: 24 },
      { label: "NYE Chaos", pct: 16 },
    ],
    batch_size: 20,
    created_at: new Date().toISOString(),
    hoursAgo: 0.5,
  },
  {
    id: "22222222-2027-4000-8000-000000000002",
    headline: "Half of India is dodging 'what's your plan' tonight",
    summary:
      "Between canceled Goa group chats, stubborn gym memberships, and four-round HR silence, humor is doing the heavy lifting. Midnight looks softer when everyone laughs together.",
    mood_breakdown: [
      { label: "Friendly Chaos", pct: 32 },
      { label: "Left In 2026", pct: 29 },
      { label: "Career Fatigue", pct: 22 },
      { label: "Still Hoping", pct: 17 },
    ],
    batch_size: 15,
    created_at: new Date().toISOString(),
    hoursAgo: 2.5,
  },
];

async function main() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!supabaseUrl || !serviceKey) {
    console.error(
      "Error: NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in .env.local or your environment."
    );
    process.exit(1);
  }

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const now = Date.now();
  const textRows = SEED_TEXTS.map(({ hoursAgo, ...rest }) => ({
    ...rest,
    created_at: new Date(now - hoursAgo * 3600 * 1000).toISOString(),
  }));

  const pulseRows = SEED_PULSES.map(({ hoursAgo, ...rest }) => ({
    ...rest,
    created_at: new Date(now - hoursAgo * 3600 * 1000).toISOString(),
  }));

  const { error: textErr } = await supabase
    .from("unsent_texts")
    .upsert(textRows, { onConflict: "client_id", ignoreDuplicates: true });

  if (textErr) {
    throw new Error(`Failed seeding unsent_texts: ${textErr.message}`);
  }

  const { error: pulseErr } = await supabase
    .from("pulse_cards")
    .upsert(pulseRows, { onConflict: "id", ignoreDuplicates: true });

  if (pulseErr) {
    throw new Error(`Failed seeding pulse_cards: ${pulseErr.message}`);
  }

  console.log(`Seed complete (idempotent): ${textRows.length} unsent_texts and ${pulseRows.length} pulse_cards ensured.`);
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});

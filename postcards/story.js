// Postcards from Cape Kiri — Interactive Branching Vignette
(function () {
  const STAMPS = [
    { id: "moth", label: "Postmark I · The Local Moon" },
    { id: "radio", label: "Postmark II · 94.8 MHz" },
    { id: "jar", label: "Postmark III · Teacup Weather" },
  ];

  const SCENES = {
    start: {
      tag: "03:14 · LANTERN ROOM",
      pm: "DEC 23",
      title: "The Watch Begins",
      prose: [
        "Rain ticks softly against the curved glass of Cape Kiri Lighthouse. Below, the black water is calm enough to hold a second, slightly wobbly moon.",
        "The great Fresnel lens turns once every twelve seconds. On the narrow brass desk beside you sit three things: a shortwave receiver humming on standby, a corked moss jar on the sill, and a paper lantern you haven't lit yet.",
      ],
      choices: [
        { text: "Strike a match and light the paper lantern.", next: "lantern" },
        { text: "Switch on the shortwave receiver at 94.8 MHz.", next: "radio" },
        { text: "Check the condensation on the moss jar.", next: "jar" },
      ],
    },
    lantern: {
      tag: "03:18 · OPEN GALLERY",
      pm: "LAMP",
      title: "Paper & Amber",
      prose: [
        "The flame catches with a quiet sigh. Warm ochre light spills across the floorboards, turning the rain-beaded window into a constellation.",
        "Within a minute, two pale celadon moths tap gently against the outside of the glass — drawn off their straight path by your little local moon.",
      ],
      choices: [
        { text: "Crack the gallery latch so they can shelter from the rain.", next: "ending_moth" },
        { text: "Carry the lantern back inside to inspect the shortwave dial.", next: "radio" },
      ],
    },
    radio: {
      tag: "03:21 · 94.8 MHz",
      pm: "CW-620",
      title: "The Third Line",
      prose: [
        "Through a veil of salt-air static, the automated harbor beacon pulses at 620 hertz. You don't even need the chart anymore to hear the words:",
        "> CAPE KIRI LIGHT ON / WATERS CALM / KEEP YOUR LAMP LIT",
        "The harbor manual only ever listed the first two lines. A faint pencil note in the margin of the logbook reads: 'Left the third line on the tape for whoever takes the late shift.'",
      ],
      choices: [
        { text: "Tap back a quiet 'THANK YOU' on the telegraph key.", next: "ending_radio" },
        { text: "Leave the radio humming softly and check the windowsill jar.", next: "jar" },
      ],
    },
    jar: {
      tag: "03:24 · WINDOWSILL",
      pm: "MOSS",
      title: "A Small Weather System",
      prose: [
        "Inside the corked apothecary glass, evening dew has gathered near the rim and begun to slide back down into the velvet moss. A pair of tiny Mycena caps glow faint amber beside a river pebble.",
        "A slate-grey isopod pauses on a fern frond, antennae testing the humid air, completely unbothered by the Atlantic storm three miles out.",
      ],
      choices: [
        { text: "Mist the glass once and write tonight's humidity in the ledger.", next: "ending_jar" },
        { text: "Step out onto the gallery with the paper lantern.", next: "lantern" },
      ],
    },
    ending_moth: {
      tag: "03:32 · POSTCARD STAMPED",
      pm: "SEAL I",
      title: "The Local Moon",
      stamp: "moth",
      prose: [
        "The latch clicks open. Both moths drift inside, circle the paper lantern twice in slow golden spirals, and settle quietly along the brass rim to dry their wings.",
        "Out past the breakwater, a night freighter flashes its bridge light once in acknowledgment. You pour a fresh cup of tea and let the spirals turn.",
      ],
      endingNote: "Earned Postmark I — The Local Moon. Every small light bends a path into an orbit for a little while.",
      choices: [],
    },
    ending_radio: {
      tag: "03:35 · POSTCARD STAMPED",
      pm: "SEAL II",
      title: "Answered in the Static",
      stamp: "radio",
      prose: [
        "Your brass key clicks out a slow reply into the rain. For ten seconds there is only the hush of the receiver — and then, half a band higher, someone on a passing trawler taps back two short dots: a harbor 'goodnight.'",
        "You add a tiny note to the logbook margin for the next keeper: '94.8 MHz still clear. Someone is listening.'",
      ],
      endingNote: "Earned Postmark II — 94.8 MHz. Even at three in the morning, the band is never completely empty.",
      choices: [],
    },
    ending_jar: {
      tag: "03:38 · POSTCARD STAMPED",
      pm: "SEAL III",
      title: "Teacup Weather",
      stamp: "jar",
      prose: [
        "One gentle spritz of mist beads along the curved glass. The isopod curls into a neat slate bead for five seconds, decides the sky isn't falling after all, and resumes its slow walk across the moss.",
        "You stamp the date in the ledger beside the humidity reading. Outside, the rain eases; inside the jar, a whole miniature season turns quietly on the sill.",
      ],
      endingNote: "Earned Postmark III — Teacup Weather. Small worlds keep their own steady time.",
      choices: [],
    },
  };

  const postcardEl = document.getElementById("postcard");
  const tagEl = document.getElementById("chapter-tag");
  const postmarkEl = document.getElementById("postmark");
  const pmSubEl = document.getElementById("pm-sub");
  const titleEl = document.getElementById("scene-title");
  const proseEl = document.getElementById("scene-prose");
  const choicesEl = document.getElementById("choices");
  const stampsPill = document.getElementById("stamps-pill");
  const stampTray = document.getElementById("stamp-tray");
  const btnRestart = document.getElementById("btn-restart");

  const earned = new Set();

  function renderTray() {
    stampsPill.textContent = `Postmarks: ${earned.size} / ${STAMPS.length}`;
    stampTray.innerHTML = "";
    for (const st of STAMPS) {
      const chip = document.createElement("span");
      chip.className = "tray-chip" + (earned.has(st.id) ? " earned" : "");
      chip.textContent = earned.has(st.id) ? st.label : "Unstamped Postmark";
      stampTray.appendChild(chip);
    }
  }

  function showScene(id, animate = true) {
    const sc = SCENES[id];
    if (!sc) return;

    const apply = () => {
      tagEl.textContent = sc.tag;
      pmSubEl.textContent = sc.pm;
      titleEl.textContent = sc.title;
      postmarkEl.classList.toggle("stamped", Boolean(sc.stamp));

      proseEl.innerHTML = "";
      for (const line of sc.prose) {
        if (line.startsWith("> ")) {
          const bq = document.createElement("blockquote");
          bq.textContent = line.slice(2);
          proseEl.appendChild(bq);
        } else {
          const p = document.createElement("p");
          p.textContent = line;
          proseEl.appendChild(p);
        }
      }

      if (sc.stamp) {
        earned.add(sc.stamp);
        renderTray();
      }

      choicesEl.innerHTML = "";
      if (sc.endingNote) {
        const note = document.createElement("div");
        note.className = "ending-badge";
        note.textContent = sc.endingNote;
        choicesEl.appendChild(note);

        const again = document.createElement("button");
        again.className = "choice-btn";
        again.textContent = "Return to 03:14 and follow another thread →";
        again.addEventListener("click", () => showScene("start", true));
        choicesEl.appendChild(again);
      } else {
        for (const ch of sc.choices) {
          const btn = document.createElement("button");
          btn.className = "choice-btn";
          btn.textContent = ch.text;
          btn.addEventListener("click", () => showScene(ch.next, true));
          choicesEl.appendChild(btn);
        }
      }
      postcardEl.classList.remove("fading");
    };

    if (animate) {
      postcardEl.classList.add("fading");
      setTimeout(apply, 180);
    } else {
      apply();
    }
  }

  btnRestart.addEventListener("click", () => showScene("start", true));

  renderTray();
  showScene("start", false);
})();

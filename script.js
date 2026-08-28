

/* ---------------- state ---------------- */

const steps = [
  "identify",
  "converse",
  "scan",
  "summary",
  "consult"
];

let stepIndex = 0;
let redFlagTriggered = false;
let chosenComplaint = null;
let micOn = false;
let docCount = 0;
let currentSumLang = "en";

const answers = {};


/* ---------------- follow-up questions ---------------- */

const followups = {

  "Chest pain": [
    {
      q: "When did it start?",
      opts: ["Just now", "Today", "Few days ago"]
    },
    {
      q: "How would you describe the pain?",
      opts: ["Sharp", "Dull ache", "Crushing / heavy"]
    },
    {
      q: "Does it spread anywhere?",
      opts: ["No", "To my left arm", "To my jaw / back"]
    },
    {
      q: "Anything that makes it worse or better?",
      opts: [
        "Worse on exertion",
        "Worse lying down",
        "Rest helps"
      ]
    }
  ],

  "Fever": [
    {
      q: "For how many days?",
      opts: ["1 day", "2-3 days", "More than a week"]
    },
    {
      q: "Any other symptoms with it?",
      opts: ["Chills", "Body ache", "Rash"]
    },
    {
      q: "Have you taken any medicine for it?",
      opts: ["No", "Paracetamol", "Something else"]
    }
  ],

  "Cough": [
    {
      q: "Is it a dry cough or with phlegm?",
      opts: ["Dry", "With phlegm", "Phlegm with blood"]
    },
    {
      q: "How long has this been going on?",
      opts: ["Few days", "1-2 weeks", "More than a month"]
    }
  ],

  "Stomach pain": [
    {
      q: "Where exactly is the pain?",
      opts: ["Upper stomach", "Lower right", "All over"]
    },
    {
      q: "Does it relate to food?",
      opts: [
        "Worse after eating",
        "Better after eating",
        "No relation"
      ]
    }
  ],

  "Headache": [
    {
      q: "How often does it happen?",
      opts: [
        "First time",
        "Occasionally",
        "Almost daily"
      ]
    },
    {
      q: "Any visual changes or nausea with it?",
      opts: [
        "No",
        "Blurred vision",
        "Nausea/vomiting"
      ]
    }
  ]

};


/* =========================================================
   STEPPER
   ========================================================= */

function renderStepper() {

  document.querySelectorAll(".step").forEach((el, i) => {

    el.classList.remove("active", "done");

    if (i < stepIndex) {
      el.classList.add("done");
    }

    if (i === stepIndex) {
      el.classList.add("active");
    }
  });


  document.querySelectorAll(".screen").forEach(screen => {
    screen.classList.remove("active");
  });


  const currentScreen = document.getElementById(
    "screen-" + steps[stepIndex]
  );

  if (currentScreen) {
    currentScreen.classList.add("active");
  }


  const backBtn = document.getElementById("backBtn");
  const nextBtn = document.getElementById("nextBtn");


  if (backBtn) {
    backBtn.style.visibility =
      stepIndex === 0 ? "hidden" : "visible";
  }


  if (nextBtn) {

    nextBtn.textContent =
      stepIndex === steps.length - 1
        ? "Finish visit"
        : "Continue";

    nextBtn.disabled = false;

    if (steps[stepIndex] === "identify") {
      updateConsentState();
    }
  }


  /* Converse initialization */

  if (
    steps[stepIndex] === "converse" &&
    document.getElementById("chatLog").children.length === 0
  ) {

    aiSay(
      "Hello, I'm here to note down your history before the doctor sees you. What's bothering you today?"
    );
  }


  /* Summary */

  if (steps[stepIndex] === "summary") {
    buildSummary();
  }


  /* Consult */

  if (steps[stepIndex] === "consult") {
    buildConsultView();
  }
}


/* =========================================================
   NAVIGATION
   ========================================================= */

function goStep(direction) {

  /* Validate consent before leaving identify */

  if (
    direction === 1 &&
    steps[stepIndex] === "identify"
  ) {

    const consent1 = document
      .getElementById("consent1")
      ?.classList.contains("on");

    const consent2 = document
      .getElementById("consent2")
      ?.classList.contains("on");


    if (!consent1 || !consent2) {

      showToast(
        "Please provide both consents to continue."
      );

      return;
    }
  }


  const nextIndex = stepIndex + direction;


  if (nextIndex < 0) {
    return;
  }


  /* Finish visit */

  if (nextIndex >= steps.length) {

    showToast(
      "Visit submitted. Summary saved to the visit record."
    );

    return;
  }


  stepIndex = nextIndex;

  renderStepper();
}


/* =========================================================
   TOAST
   ========================================================= */

function showToast(message) {

  const toast = document.getElementById("toast");

  if (!toast) {
    console.warn(message);
    return;
  }


  toast.textContent = message;

  toast.classList.add("show");


  clearTimeout(window._toastTimer);


  window._toastTimer = setTimeout(() => {

    toast.classList.remove("show");

  }, 2600);
}


/* =========================================================
   IDENTIFY
   ========================================================= */

function setupChipSelection(containerId) {

  const container =
    document.getElementById(containerId);

  if (!container) return;


  container.addEventListener("click", event => {

    const chip =
      event.target.closest(".chip");

    if (!chip) return;


    [...container.children].forEach(item => {
      item.classList.remove("selected");
    });


    chip.classList.add("selected");
  });
}


setupChipSelection("langChips");
setupChipSelection("idChips");


/* ---------------- audio ---------------- */

function playAudioIcon(element) {

  element.style.background =
    "var(--teal-600)";

  element.style.color = "#fff";


  setTimeout(() => {

    element.style.background = "";
    element.style.color = "";

  }, 500);


  showToast(
    "Playing audio explanation in your selected language…"
  );
}


/* ---------------- consent ---------------- */

function updateConsentState() {

  const c1 = document
    .getElementById("consent1")
    ?.classList.contains("on");

  const c2 = document
    .getElementById("consent2")
    ?.classList.contains("on");


  const nextBtn =
    document.getElementById("nextBtn");


  if (!nextBtn) return;


  nextBtn.disabled =
    !(c1 && c2) &&
    steps[stepIndex] === "identify";
}


/* =========================================================
   CONVERSE
   ========================================================= */

function aiSay(text, alert = false) {

  const log =
    document.getElementById("chatLog");

  if (!log) return;


  const bubble =
    document.createElement("div");


  bubble.className =
    "bubble " +
    (alert ? "alert" : "ai");


  bubble.textContent =
    (alert ? "⚠️ " : "") + text;


  log.appendChild(bubble);


  log.scrollTop = log.scrollHeight;
}


function userSay(text) {

  const log =
    document.getElementById("chatLog");

  if (!log) return;


  const bubble =
    document.createElement("div");


  bubble.className = "bubble user";

  bubble.textContent = text;


  log.appendChild(bubble);


  log.scrollTop = log.scrollHeight;
}


/* ---------------- chief complaint ---------------- */

document
  .getElementById("chiefComplaintPicker")
  .addEventListener("click", event => {

    const chip =
      event.target.closest(".chip");

    if (!chip) return;


    chosenComplaint =
      chip.dataset.cc;


    answers.complaint =
      chosenComplaint;


    document.getElementById(
      "chiefComplaintPicker"
    ).style.display = "none";


    userSay(chosenComplaint);


    document.getElementById(
      "voiceRow"
    ).style.display = "flex";


    runFollowups(
      chosenComplaint,
      0
    );
  });


/* ---------------- followups ---------------- */

function runFollowups(complaint, index) {

  const list =
    followups[complaint] || [];


  const picker =
    document.getElementById(
      "followupPicker"
    );


  if (!picker) return;


  /* Finished */

  if (index >= list.length) {

    picker.style.display = "none";


    aiSay(
      "Thank you — that's a clear picture. We'll add this to your history summary."
    );


    return;
  }


  const item = list[index];


  setTimeout(() => {

    aiSay(item.q);


    picker.innerHTML = "";


    item.opts.forEach(option => {

      const chip =
        document.createElement("div");


      chip.className = "chip";

      chip.textContent = option;


      chip.addEventListener(
        "click",
        () => {

          userSay(option);


          /* Save answer */

          if (!answers[complaint]) {
            answers[complaint] = [];
          }


          answers[complaint][index] =
            option;


          picker.style.display =
            "none";


          /* Red flag */

          if (
            complaint === "Chest pain" &&
            (
              option.includes("left arm") ||
              option.includes("jaw") ||
              option.includes("Crushing")
            )
          ) {

            if (!redFlagTriggered) {

              redFlagTriggered = true;


              setTimeout(() => {

                aiSay(
                  "This pattern needs urgent attention. Flagging you for priority triage now.",
                  true
                );

              }, 300);
            }
          }


          runFollowups(
            complaint,
            index + 1
          );
        }
      );


      picker.appendChild(chip);

    });


    picker.style.display = "flex";

  }, 500);
}


/* =========================================================
   MICROPHONE
   ========================================================= */

function toggleMic() {

  micOn = !micOn;


  const button =
    document.getElementById("micBtn");

  const hint =
    document.getElementById("micHint");


  if (!button || !hint) return;


  button.classList.toggle(
    "listening",
    micOn
  );


  if (micOn) {

    hint.textContent =
      "Listening… speak now.";


    setTimeout(() => {

      if (!micOn) return;


      userSay(
        "(voice note captured)"
      );


      aiSay(
        "Got it, noted in your history."
      );


      micOn = false;


      button.classList.remove(
        "listening"
      );


      hint.textContent =
        "Tap the mic and speak — or use the options above.";

    }, 1800);

  } else {

    hint.textContent =
      "Tap the mic and speak — or use the options above.";
  }
}


/* =========================================================
   SCAN
   ========================================================= */

const mockDocs = [

  {
    name: "Prescription  : 12 Jun 2026",
    entities: [
      "Amoxicillin 500mg",
      "Diagnosis: Sinusitis"
    ],
    flags: []
  },

  {
    name: "Lab Report : CBC, 3 Jul 2026",
    entities: [
      "Hb : 10.2 g/dL",
      "WBC : 7,800 /µL"
    ],
    flags: [
      "Hb low"
    ]
  },

  {
    name: "Discharge Summary : 2024",
    entities: [
      "Appendectomy",
      "No complications"
    ],
    flags: []
  }

];


function startScanDemo() {

  if (
    docCount >= mockDocs.length
  ) {

    showToast(
      "All sample documents scanned."
    );

    return;
  }


  const doc =
    mockDocs[docCount++];


  const list =
    document.getElementById(
      "docList"
    );


  const item =
    document.createElement("div");


  item.className = "doc-item";


  item.innerHTML = `

    <div class="doc-icon">
      📄
    </div>

    <div class="doc-meta">

      <div class="doc-name">
        ${doc.name}
      </div>

      <div class="doc-status">
        Scanning &amp; running OCR…
      </div>

      <div class="progress-track">
        <div class="progress-fill"></div>
      </div>

      <div
        class="entity-chips"
        style="display:none;"
      ></div>

    </div>
  `;


  list.prepend(item);


  const progress =
    item.querySelector(
      ".progress-fill"
    );


  const status =
    item.querySelector(
      ".doc-status"
    );


  const chips =
    item.querySelector(
      ".entity-chips"
    );


  requestAnimationFrame(() => {
    progress.style.width = "100%";
  });


  setTimeout(() => {

    status.textContent =
      "Extracted · added to timeline";


    chips.style.display = "flex";


    doc.entities.forEach(entity => {

      const chip =
        document.createElement("span");


      chip.className =
        "entity-chip";


      chip.textContent =
        entity;


      chips.appendChild(chip);
    });


    doc.flags.forEach(flag => {

      const chip =
        document.createElement("span");


      chip.className =
        "entity-chip flag";


      chip.textContent =
        "⚑ " + flag;


      chips.appendChild(chip);
    });

  }, 1500);
}


/* =========================================================
   SUMMARY DATA
   ========================================================= */

const summaryData = {

  en: {

    "Chief Complaint": () =>
      chosenComplaint ||
      "Not specified",


    "History of Present Illness": () => {

      if (
        chosenComplaint ===
        "Chest pain"
      ) {

        return (
          "Chest pain, " +
          "onset today, described as " +
          "crushing, radiating to left arm. " +
          "Worse on exertion."
        );
      }


      if (chosenComplaint) {

        return (
          `${chosenComplaint} reported by patient with details captured during intake.`
        );
      }


      return "Pending intake.";
    },


    "Past Medical / Surgical History": () =>
      "Appendectomy (2024). No known chronic illness reported.",


    "Drug & Allergy History": () =>
      "Amoxicillin 500mg (recent course, 12 Jun 2026). No known drug allergies.",


    "Family History": () =>
      "Father — hypertension. No other significant family history reported.",


    "Personal History": () =>
      "Non-smoker. Occasional alcohol use. Vegetarian diet.",


    "Review of Systems": () =>
      "No other systemic complaints volunteered during intake.",


    "Prior Investigations": () =>
      "CBC (3 Jul 2026): Hb 10.2 g/dL (low), WBC 7,800/µL (normal)."
  },


  hi: {

    "मुख्य शिकायत": () =>
      chosenComplaint ||
      "उल्लेख नहीं किया गया",


    "वर्तमान बीमारी का विवरण": () =>
      chosenComplaint === "Chest pain"
        ? "सीने में दर्द, आज शुरू हुआ, दबाव जैसा, बाएं हाथ तक फैल रहा है। परिश्रम से बढ़ता है।"
        : chosenComplaint
          ? `${chosenComplaint} — मरीज़ द्वारा बताया गया, विवरण दर्ज किया गया।`
          : "जानकारी लंबित है।",


    "पूर्व चिकित्सा / शल्य इतिहास": () =>
      "एपेंडेक्टोमी (2024)। कोई ज्ञात दीर्घकालिक बीमारी नहीं बताई गई।",


    "दवा एवं एलर्जी इतिहास": () =>
      "एमोक्सिसिलिन 500mg (हाल का कोर्स, 12 जून 2026)। कोई ज्ञात दवा एलर्जी नहीं।",


    "पारिवारिक इतिहास": () =>
      "पिता — उच्च रक्तचाप। अन्य कोई विशेष पारिवारिक इतिहास नहीं।",


    "व्यक्तिगत इतिहास": () =>
      "धूम्रपान नहीं करते। कभी-कभी शराब का सेवन। शाकाहारी भोजन।",


    "प्रणाली समीक्षा": () =>
      "जांच के दौरान कोई अन्य प्रणालीगत शिकायत नहीं बताई गई।",


    "पूर्व जांच परिणाम": () =>
      "सीबीसी (3 जुलाई 2026): Hb 10.2 g/dL (कम), WBC 7,800/µL (सामान्य)।"
  }

};


/* =========================================================
   SUMMARY
   ========================================================= */

function setSummaryLang(
  language,
  element
) {

  currentSumLang = language;


  if (element) {

    [
      ...element.parentElement.children
    ].forEach(chip => {

      chip.classList.remove(
        "selected"
      );

    });


    element.classList.add(
      "selected"
    );
  }


  buildSummary();
}


function buildSummary() {

  const banner =
    document.getElementById(
      "summaryRedFlag"
    );


  if (banner) {

    banner.style.display =
      redFlagTriggered
        ? "flex"
        : "none";
  }


  const wrapper =
    document.getElementById(
      "summaryBody"
    );


  if (!wrapper) return;


  wrapper.innerHTML = "";


  const data =
    summaryData[currentSumLang];


  Object.keys(data).forEach(key => {

    const section =
      document.createElement("div");


    section.className =
      "summary-section";


    const body =
      data[key]();


    section.innerHTML = `

      <div class="sec-label">
        ${key}
      </div>

      <div
        class="sec-body"
        contenteditable="true"
      >
        ${body}
      </div>

    `;


    wrapper.appendChild(section);

  });
}


/* =========================================================
   CONSULT
   ========================================================= */

function buildConsultView() {

  const wrapper =
    document.getElementById(
      "consultSummaryBody"
    );


  if (!wrapper) return;


  wrapper.innerHTML = "";


  const data =
    summaryData.en;


  Object.keys(data).forEach(key => {

    const section =
      document.createElement("div");


    section.className =
      "summary-section";


    section.innerHTML = `

      <div class="sec-label">
        ${key}
      </div>

      <div class="sec-body">
        ${data[key]()}
      </div>

    `;


    wrapper.appendChild(section);

  });


  /* Show red flag in physician view */

  if (redFlagTriggered) {

    const alert =
      document.createElement("div");


    alert.className =
      "redflag-banner";


    alert.style.marginTop =
      "14px";


    alert.innerHTML =
      "⚠️ Priority triage flag — urgent review recommended";


    wrapper.prepend(alert);
  }
}


/* =========================================================
   INIT
   ========================================================= */

document.addEventListener(
  "DOMContentLoaded",
  () => {

    updateConsentState();

    renderStepper();

  }
);

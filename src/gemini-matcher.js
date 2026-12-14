(function initialiseGeminiMatcher(root) {
  "use strict";

  const LABEL_ATTRIBUTES = Object.freeze([
    "aria-label", "title", "data-tooltip", "data-original-title", "data-tooltip-text",
    "data-tooltip-content", "data-tooltip-label", "data-title", "data-label", "aria-description"
  ]);
  const REFERENCE_LABEL_ATTRIBUTES = Object.freeze(["aria-labelledby", "aria-describedby"]);
  const WORKSPACE_AGENT_PATTERNS = Object.freeze([
    /\bGemini\s+agents?\b/i,
    /\bMinis\b/i,
    /\b(?:personal|team|coworker|speciali[sz]ed)\s+minis?\b/i,
    /\b(?:coworker|speciali[sz]ed)\s+agents?\b/i,
    /\bmini\s+agents?\b/i,
    /\b(?:create|add|manage|invite|mention|select|choose|insert|assign)\s+(?:(?:a|the)\s+)?(?:(?:personal|team|coworker|speciali[sz]ed)\s+)?minis?\b/i,
    /\b(?:create|manage|invite|select|choose)\s+(?:a\s+)?Gemini\s+agents?\b/i,
    /\bAsk\s+(?:the\s+)?Gemini\s+agent\b/i,
    /\b(?:delegate|hand\s+off)\s+(?:work|tasks?|requests?)\s+to\s+Gemini\b/i,
    /\b(?:delegate|hand\s+off)\s+to\s+Gemini\b/i,
    /\bSend\s+to\s+Gemini\b/i,
    /\bSpecialized\s+coworker\s+agents?\b/i
  ]);
  const GMAIL_INBOX_PATTERNS = Object.freeze([
    /\bAI\s+Inbox\b/i,
    /\bSuggested\s+to[- ]?dos?\b/i,
    /\bTopics?\s+to\s+catch\s+up\s+on\b/i,
    /\bBundled\s+for\s+you\b/i,
    /\bPriority\s+tasks?\b/i
  ]);
  const CHAT_RECAP_PATTERNS = Object.freeze([
    /\bAutomated\s+meeting\s+recaps?\b/i,
    /\bMeeting\s+recaps?\b/i,
    /\bRecaps?\s+from\s+(?:Google\s+)?Meet\b/i
  ]);
  const SEARCH_AI_OVERVIEW_PATTERNS = Object.freeze([
    /^AI\s+Overview\b/i,
    /^Organized\s+with\s+AI\b/i,
    /\bAI[-\s]+organized\s+results?\b/i,
    /Übersicht\s+mit\s+KI/i,
    /prezentare\s+generală\s+generată\s+de\s+ai/i,
    /AI による概要/,
    /Обзор от ИИ/,
    /AI 摘要/,
    /AI-overzicht/i,
    /AI-oversigt/i,
    /Vista creada con IA/i,
    /Přehled od AI/i,
    /Aperçu IA/i
  ]);
  const PANEL_HEADING_PATTERNS = Object.freeze([
    ...SEARCH_AI_OVERVIEW_PATTERNS, /^AI[-\s]+generated\s+(?:answer|response|summary)\b/i,
    /^AI\s+(?:answer|response|summary|inbox)\b/i,
    /^Gemini\s*$/i, /^Gemini\s+(?:assistant|response|summary|side\s+panel)\b/i,
    /^Ask\s+(?:Maps|Photos|YouTube|Studio)\b/i,
    /^Suggested\s+to[- ]?dos?$/i, /^Topics?\s+to\s+catch\s+up\s+on$/i,
    /^Bundled\s+for\s+you$/i, /^Priority\s+tasks?$/i,
    /^Automated\s+meeting\s+recaps?$/i, /^Meeting\s+recaps?$/i,
    /^Recaps?\s+from\s+(?:Google\s+)?Meet$/i
  ]);
  const INTERACTIVE_ROLES = new Set([
    "button", "link", "menuitem", "menuitemcheckbox", "menuitemradio",
    "tab", "combobox", "option", "switch"
  ]);
  const PANEL_ROLES = new Set(["region", "dialog", "alertdialog", "complementary"]);

  // These terms are intentionally broad, but are only examined on labelled
  // controls, interactive elements and semantic panels - not ordinary prose.
  const GLOBAL_AI_PATTERNS = Object.freeze([
    /^\s*Gemini\s*$/i, /\b(?:Open|Launch|Start|Use)\s+(?:Google\s+)?Gemini\b/i,
    /\bAsk\s+AI\b/i, /\bGemini\s+side\s+panel\b/i,
    ...WORKSPACE_AGENT_PATTERNS,
    /\bartificial intelligence\b/i,
    /^\s*AI\s*$/i,
    /\bAI[-\s]*(?:powered|generated|assisted|driven|enabled|based|enhanced)\b/i,
    /\b(?:Ask|Chat|Talk|Work|Create|Generate|Write|Summari[sz]e)\s+(?:with\s+)?(?:Google\s+)?Gemini\b/i,
    /\b(?:Gemini|AI)\s+(?:assistant|agent|panel|chat|overviews?|summary|summar(?:y|ies)|mode|tools?|function|inbox|canvas|insights?|suggestions?|generation|creation|editing|dubbing|translation)\b/i,
    /Ask (?:YouTube|Studio|Advisor|Adviser)/i,
    /\bSide\s+Panel\s+Chat\b/i,
    /\bCode\s+Explain\b/i,
    /\bSearch\s+Summaries?\b/i,
  ]);

  const PROMOTION_PATTERNS = Object.freeze([
    /\bGet\s+more\s+with\s+(?:Google\s+Workspace|Google\s+AI)\b/i,
    /\b(?:Google\s+Workspace|Google\s+AI)\s+(?:upgrade\s+)?(?:offers?|promotions?|promos?)\b/i,
    /\bUpgrade\s+(?:to|your)\s+(?:Google\s+Workspace|Google\s+AI|Gemini)\b/i,
    /\bTry\s+(?:Google\s+Workspace|Google\s+AI)\s+(?:features?|plans?)\b/i,
    /\b(?:Try|Get|Explore)\s+(?:Google\s+)?Gemini\s+(?:Advanced|Pro|Ultra|Business|Enterprise)\b/i,
    /\bGemini\s+(?:Advanced|Pro|Ultra|Business|Enterprise)\s+(?:trial|plans?|offers?|promotions?|promos?|upgrades?)\b/i,
    /\bStart\s+(?:a\s+)?(?:free\s+)?Gemini\s+trial\b/i,
    /\bGet\s+more\s+with\s+Gemini\b/i,
    /\bGoogle\s+One\s+AI\s+Premium\b/i
  ]);

  const SEARCH_PATTERNS = Object.freeze([
    ...SEARCH_AI_OVERVIEW_PATTERNS, /\bAI[-\s]+answers?\b/i, /\bAI[-\s]+responses?\b/i, /\bAI\s+tools?\b/i,
    /\bmodel\s+picker\b/i, /\bGoogle\s+Labs\b/i,
    /\bAI\s+(?:offers?|promotions?|promos?)\b/i,
    /\bGoogle\s+AI\s+(?:offers?|promotions?|plans?)\b/i,
    /\bTry\s+(?:Google\s+AI|AI\s+Mode)\b/i,
    /\bPersonal\s+Intelligence\b/i, /\bTry\s+it\s+on\b/i,
    /\bVirtual\s+try[- ]?on\b/i, ...PROMOTION_PATTERNS
  ]);
  const GMAIL_PATTERNS = Object.freeze([
    ...GMAIL_INBOX_PATTERNS, /\b(?:email|conversation|thread|search)\s+summar(?:y|ies)\b/i,
    /\bAI\s+Overview\b/i,
    /\bSummari[sz]e\s+(?:this\s+)?(?:email|thread|conversation|message)\b/i,
    /\bWhat(?:'|’)s\s+this\s+email\s+about\??/i, /\bHelp\s+me\s+write\b/i,
    /\bProofread\b/i, /\bRefine\b/i, /\bAI[-\s]+(?:editing|writing)\b/i,
    /\bSuggested\s+repl(?:y|ies)\b/i, /\bSuggest\s+a\s+reply\b/i,
    /\bAutomate\b/i, /\bWorkspace\s+Studio\b/i, /^\s*Studio\s*$/i,
    /\bGmail\s+Live\b/i, /\bTalk\s+to\s+(?:Gmail|your\s+inbox)\b/i,
    /\bVoice\s+in\s+Gmail\b/i,
    /\bHelp\s+me\s+schedule\b/i, /\bDescribe\s+your\s+change\b/i, ...PROMOTION_PATTERNS
  ]);
  const DRIVE_PATTERNS = Object.freeze([
    /\bSummari[sz](?:e|ing|ed)?\s+(?:this\s+)?(?:file|folder|document|drive)\b/i,
    /\b(?:file|folder)\s+summar(?:y|ies)\b/i, /\bCatch[-\s]?up(?:\s+suggestions?)?\b/i,
    /\bAudio\s+Overviews?\b/i, /\bCreate\s+audio\s+overview\b/i,
    /\bAI[-\s]+search\b/i, /\bSearch\s+with\s+AI\b/i,
    /\bAI\s+prompt\s+suggestions?\b/i, /\bAsk\s+Gemini\b/i,
    /\bCatch\s+me\s+up\b/i, /\bOrganize\s+my\s+files\b/i, /\bFile\s+organization\b/i,
    ...PROMOTION_PATTERNS
  ]);
  const DOCS_PATTERNS = Object.freeze([
    /\bHelp\s+me\s+write\b/i, /\bProofread\b/i, /\bRefine\b/i,
    /\bAI\s+editing\b/i, /\bAI[-\s]+(?:editing|writing|search|prompt)\s+suggestions?\b/i,
    /\bFloating\s+AI\s+prompts?\b/i, /\bAI\s+summar(?:y|ies)\b/i,
    /\bListen\s+to\s+this\s+tab\b/i, /\bListen\s+to\s+document\s+summary\b/i,
    /\bGenerate\s+audio\b/i, /\bAudio\s+generation\b/i, /\bGoogle\s+Pics\b/i,
    /\bDescribe\s+your\s+change\b/i,
    /\bCreate\s+personalized\s+documents?\b/i, /\bSummari[sz]e\s+(?:a|this)\s+document\b/i,
    /\bWrite\s+and\s+edit\b/i,
    /\bGenerate\s+(?:an?\s+)?(?:AI\s+)?images?\b/i, /\bAI\s+image\s+generation\b/i,
    /\bCreate\s+(?:an?\s+)?(?:AI\s+)?images?\b/i,
    /\bGenerate\s+(?:an?\s+)?(?:AI\s+)?tables?\s+(?:with|using)\s+(?:AI|Gemini)\b/i,
    /\bCreate\s+(?:a\s+)?(?:table|image|document|chart|content)\s+(?:with|using)\s+(?:Google\s+)?Gemini\b/i,
    /\bAI\s+tables?\b/i, /\bGenerate\s+(?:AI\s+)?columns?\s+(?:with|using)\s+(?:AI|Gemini)\b/i,
    ...PROMOTION_PATTERNS
  ]);
  const SHEETS_PATTERNS = Object.freeze([
    ...DOCS_PATTERNS, /\bCanvas\b/i, /\bAI\s+tables?\b/i, /\bAI\s+columns?\b/i,
    /\bAI\s+analysis\b/i, /\bGenerate\s+insights\b/i, /\bAnalyze\s+data\b/i, /\bAnalysis\s+suggestions?\b/i,
    /\bAnaly[sz]e\s+(?:this\s+)?(?:spreadsheet|sheet|data)\s+with\s+AI\b/i,
    /\bHelp\s+me\s+analy[sz]e\b/i, /\bAI\s+function\b/i, /\bInsert\s+AI\s+column\b/i,
    /\bAI\s+column\b/i, /\bFill\s+(?:with\s+)?Gemini\b/i, /\bEnhanced\s+Smart\s+Fill\b/i
  ]);
  const SLIDES_PATTERNS = Object.freeze([
    ...DOCS_PATTERNS, /\b(?:Generate|Create)\s+(?:new\s+)?slides?\b/i,
    /\b(?:Generate|Create)\s+(?:a\s+)?presentation\b/i,
    /\bHelp\s+me\s+create\s+a\s+slide\b/i, /\bHelp\s+me\s+visuali[sz]e\b/i,
    /\bGenerate\s+and\s+edit\s+slides?\b/i,
    /\bSummari[sz]e\s+(?:this\s+)?presentation\b/i,
    /\bTurn\s+into\s+video\b/i, /\bGenerate\s+video\b/i,
    /\bRemove\s+image\s+backgrounds?\b/i, /\bGoogle\s+Pics\b/i
  ]);
  const YOUTUBE_PATTERNS = Object.freeze([
    /\bAsk\s+AI\b/i, /\bAsk\s+YouTube\b/i,
    /\bSummari[sz]e\s+(?:this\s+)?video\b/i, /\bVideo\s+summar(?:y|ies)\b/i,
    /\bAI\s+video\s+summar(?:y|ies)\b/i, /\bAI\s+discover(?:y|ies)\b/i,
    /\bDiscover\s+with\s+AI\b/i, /\bAI[-\s]+(?:dubbing|dubbed)\b/i
  ]);
  const YOUTUBE_STUDIO_PATTERNS = Object.freeze([
    /\bAsk\s+Studio\b/i, /\bChannel\s+assistant\b/i, /\bCatch[-\s]?ups?\b/i,
    /\bInspiration(?:\s+and\s+brainstorming)?\b/i, /\bBrainstorm(?:ing)?\b/i,
    /\b(?:Generate|Create)\s+(?:an?\s+)?(?:AI\s+)?thumbnails?\b/i,
    /\bAI\s+thumbnails?\b/i, /\bAI[-\s]+(?:dubbing|dubbed)\b/i,
    /\bAuto[-\s]?dubbing\b/i, /\bGenerate\s+(?:video\s+)?titles?\b/i
  ]);
  const MEET_PATTERNS = Object.freeze([
    /\bTake\s+notes\s+for\s+me\b/i, /\bIn[-\s]?person\s+(?:AI\s+)?notes\b/i,
    /\bAI\s+meeting\s+notes\b/i, /\bMeeting\s+summary\b/i,
    /\bSummary\s+so\s+far\b/i, /\bAsk\s+Gemini\b/i,
    /\bGenerate\s+(?:a\s+)?background\b/i, /\bStudio\s+sound\b/i,
    /\bStudio\s+look\b/i, /\bStudio\s+lighting\b/i, /\bAdaptive\s+audio\b/i,
    /\bSpeech\s+translation\b/i, /\bTranslate\s+speech\b/i, /\bTranslated\s+captions\b/i
  ]);
  const CHAT_PATTERNS = Object.freeze([
    ...CHAT_RECAP_PATTERNS, /\bAsk\s+Gemini\b/i, /\bGemini\s+in\s+Chat\b/i,
    /\bSummari[sz]e\s+(?:this\s+)?(?:space|conversation|chat)s?\b/i,
    /\b(?:Create|List)\s+action\s+items\b/i, /\bAsk\s+about\s+this\s+conversation\b/i,
    /\bAnswer\s+questions\b/i, /\bAI\s+Overview\b/i, /\bSummarize\s+unread\b/i, /\bSummarize\s+(?:this\s+)?file\b/i,
    /\bAutomatic\s+translation\b/i, /\bTranslate\s+(?:messages|conversation)\b/i,
    /\bHelp\s+me\s+write\b/i, /\bDraft\s+(?:a\s+)?(?:message|reply)\b/i
  ]);
  const KEEP_PATTERNS = Object.freeze([
    /\bTalk\s+to\s+Keep\b/i, /\bVoice\s+(?:notes?|assistant)\b/i,
    /\bGemini\s+in\s+Keep\b/i, /\bBrainstorm\s+with\s+Keep\b/i,
    /\bHelp\s+me\s+write\b/i, /\bAI\s+notes?\b/i
  ]);
  const FORMS_PATTERNS = Object.freeze([
    /\bHelp\s+me\s+create\s+(?:a\s+)?form\b/i,
    /\bCreate\s+(?:a\s+)?form\s+with\s+Gemini\b/i,
    /\bGemini\s+in\s+Forms\b/i,
    /\bGenerate\s+questions?\b/i, /\bSummari[sz]e\s+responses?\b/i
  ]);
  const MAPS_PATTERNS = Object.freeze([
    /\bAsk\s+Maps\b/i, /\bGemini\s+in\s+navigation\b/i,
    /\bNavigate\s+with\s+Gemini\b/i, /\bAsk\s+Gemini\b/i,
    /\bPersonal\s+Intelligence\b/i
  ]);
  const PHOTOS_PATTERNS = Object.freeze([
    /\bAsk\s+Photos\b/i, /\bGemini\s+features?\s+in\s+Photos\b/i,
    /\bPhoto\s+to\s+video\b/i, /\bPhoto\s+remix\b/i, /\bVideo\s+remix\b/i,
    /\bMagic\s+Editor\b/i, /\bReimagine\b/i, /\bAI\s+(?:create|edit|enhance)\b/i
  ]);
  const CALENDAR_PATTERNS = Object.freeze([
    /\bAsk\s+Gemini\b/i, /\bGemini\s+assistant\b/i, /\bAI\s+summary\b/i,
    /\bHelp\s+me\s+schedule\b/i, /\bSchedule\s+with\s+Gemini\b/i,
    /\bAI\s+meeting\s+notes\b/i
  ]);
  const ADS_PATTERNS = Object.freeze([
    /\bAI\s+asset\s+generation\b/i, /\bGenerate\s+(?:AI\s+)?assets?\b/i,
    /\bAI[-\s]+generated\s+assets?\b/i, /\bAd\s+creation\s+assistant\b/i,
    /\bCreate\s+(?:an?\s+)?ad\s+with\s+AI\b/i,
    /\bAI[-\s]+powered\s+ad\s+creation\b/i
  ]);
  const CLOUD_PATTERNS = Object.freeze([
    /\bCode\s+Assist\b/i, /\bCloud\s+Assist\b/i, /\bAI\s+code\s+help\b/i,
    /\bGemini\s+in\s+(?:Google\s+)?Cloud\b/i
  ]);
  const DEVELOPERS_PATTERNS = Object.freeze([
    /\bAI\s+summar(?:y|ies)\b/i, /\bAI\s+code\s+help\b/i,
    /\bCode\s+Assist\b/i, /\bExplain\s+(?:this\s+)?code\b/i,
    /\bAI\s+Overview\b/i, /^\s*Gemini\s*$/i
  ]);
  const VIDS_PATTERNS = Object.freeze([
    /\bCreate AI videos?\b/i, /\bGenerate video\b/i, /\bAI video clips?\b/i,
    /\bHelp me create\b/i, /\bAI avatars?\b/i, /\bAI voice[-\s]?overs?\b/i,
    /\bGenerate (?:AI )?images?\b/i, /\bImage generation\b/i,
    /\bBackground removal\b/i, /\bMusic generation\b/i,
    /\bSlides to Vids\b/i, /\bEdit videos?\b/i
  ]);
  const ANALYTICS_PATTERNS = Object.freeze([
    /\bAsk\s+Advis[eo]r\b/i, /^\s*Gemini\s*$/i,
    /\bGemini\s+in\s+(?:Google\s+)?Analytics\b/i,
    /\bAI\s+insights?\b/i, /\bAI\s+analytics?\b/i
  ]);
  const VOICE_PATTERNS = Object.freeze([
    /\bTake\s+notes\s+for\s+me\b/i, /\bAI\s+call\s+notes?\b/i,
    /\bCall\s+summary\b/i, /\bCall\s+transcription\b/i
  ]);
  const WORKSPACE_STUDIO_PATTERNS = Object.freeze([
    /\bDescribe\s+a\s+task\s+for\s+Gemini\b/i,
    /\bCreate\s+(?:a\s+)?flow\s+with\s+Gemini\b/i,
    /\bWorkspace\s+Studio\b/i, /\bAI[-\s]+powered\s+steps?\b/i,
    /\bCreate\s+flows?\s+with\s+Gemini\b/i
  ]);

  const COLAB_PATTERNS = Object.freeze([
    /^\s*Gemini\s*$/i,
    /\bGemini\s+agents?\b/i,
    /\bMinis\b/i,
    /\bSpecialized\s+coworker\s+agents?\b/i, /\bColab\s+AI\b/i, /\bAI\s+autocomplete\b/i,
    /\bAI[-\s]+enabled\s+autocompletions?\b/i, /\bHelp\s+me\s+code\b/i,
    /\bExplain\s+code\b/i, /\bGenerate\s+code\b/i, /\bFix\s+errors?\b/i,
    /\bData\s+Science\s+Agent\b/i, /\bAI[-\s]+first\s+Colab\b/i
  ]);

  function readAttribute(element, name) {
    return element && typeof element.getAttribute === "function" ? element.getAttribute(name) : null;
  }
  function normalizeText(value) {
    return String(value == null ? "" : value).replace(/\s+/g, " ").trim();
  }
  function matchesAny(value, patterns) {
    const text = normalizeText(value);
    return Boolean(text) && patterns.some((pattern) => pattern.test(text));
  }
  function hostnameOf(context) {
    return String(context && context.hostname || "").toLowerCase().replace(/\.$/, "").replace(/^www\./, "");
  }
  function serviceFor(context) {
    const host = hostnameOf(context);
    const path = String(context && context.pathname || "/");
    if (host === "mail.google.com") return "gmail";
    if (host === "drive.google.com") return "drive";
    if (host === "docs.google.com") return path.startsWith("/spreadsheets") ? "sheets" : path.startsWith("/presentation") ? "slides" : "docs";
    if (host === "calendar.google.com") return "calendar";
    if (host === "meet.google.com") return "meet";
    if (host === "chat.google.com") return "chat";
    if (host === "keep.google.com") return "keep";
    if (host === "forms.google.com") return "forms";
    if (host === "colab.research.google.com") return "colab";
    if (host === "voice.google.com") return "voice";
    if (host === "studio.firebase.google.com") return "firebaseStudioApp";
    if (host === "shopping.google.com") return "shopping";
    if (host === "studio.workspace.google.com") return "workspaceStudio";
    if (host === "sites.google.com") return "sites";
    if (host === "maps.google.com") return "maps";
    if (host === "photos.google.com") return "photos";
    if (host === "gemini.google.com") return "geminiApp";
    if (host === "notebooklm.google.com") return "notebooklmApp";
    if (host === "aistudio.google.com") return "aiStudioApp";
    if (host === "labs.google") {
      if (path.startsWith("/projectgenie")) return "projectGenieApp";
      if (path.startsWith("/fx/tools/flow")) return "flowApp";
      if (path.startsWith("/pillowfort")) return "pillowfortApp";
      if (path.startsWith("/tabletop")) return "tabletopApp";
      if (path.startsWith("/disco")) return "discoApp";
      if (path.startsWith("/playground")) return "playgroundApp";
      if (path.startsWith("/playwithputty")) return "puttyApp";
      if (path.startsWith("/science")) return "labsScienceApp";
      return "labsApp";
    }
    if (host === "vids.google.com") return "vids";
    if (host === "flow.google") return "flowApp";
    if (host === "stitch.google") return "stitchLoopApp";
    if (host === "flowmusic.app" || host === "www.flowmusic.app") return "flowMusicApp";
    if (host === "stax.withgoogle.com") return "staxApp";
    if (host === "learnyourway.withgoogle.com") return "learnYourWayApp";
    if (host === "research.google.com" && path.startsWith("/p/vantage")) return "vantageApp";
    if (host === "jules.google") return "julesApp";
    if (host === "stitch.withgoogle.com") return "stitchApp";
    if (host === "opal.google") return "opalApp";
    if (host === "labs.google.com") {
      if (path.startsWith("/cc")) return "ccApp";
      return "pomelliApp";
    }
    if (/^google\.[a-z.]+$/.test(host)) return path.startsWith("/shopping") ? "shopping" : "search";
    if (host === "youtube.com" || host.endsWith(".youtube.com")) return host === "studio.youtube.com" ? "youtubeStudio" : "youtube";
    if (host === "ads.google.com") return "ads";
    if (host === "console.cloud.google.com") return "cloud";
    if (host === "developers.google.com") return "developers";
    if (host === "analytics.google.com") return "analytics";
    return null;
  }
  function patternsForService(service) {
    const map = {
      search: SEARCH_PATTERNS, shopping: SEARCH_PATTERNS, gmail: GMAIL_PATTERNS, drive: DRIVE_PATTERNS,
      docs: DOCS_PATTERNS, sheets: SHEETS_PATTERNS, slides: SLIDES_PATTERNS,
      meet: MEET_PATTERNS, chat: CHAT_PATTERNS, keep: KEEP_PATTERNS,
      forms: FORMS_PATTERNS, maps: MAPS_PATTERNS, photos: PHOTOS_PATTERNS,
      calendar: CALENDAR_PATTERNS, youtube: YOUTUBE_PATTERNS,
      youtubeStudio: YOUTUBE_STUDIO_PATTERNS, vids: VIDS_PATTERNS, ads: ADS_PATTERNS,
      cloud: CLOUD_PATTERNS, developers: DEVELOPERS_PATTERNS, analytics: ANALYTICS_PATTERNS,
      voice: VOICE_PATTERNS, workspaceStudio: WORKSPACE_STUDIO_PATTERNS,
      colab: COLAB_PATTERNS
    };
    return map[service] || [];
  }
  function isInteractive(element) {
    const tag = String(element && element.tagName || "").toLowerCase();
    const role = String(readAttribute(element, "role") || "").toLowerCase();
    return tag === "button" || tag === "a" || INTERACTIVE_ROLES.has(role);
  }
  function referencedText(element, attributeName) {
    const ids = String(readAttribute(element, attributeName) || "").trim().split(/\s+/).filter(Boolean);
    const ownerDocument = element && element.ownerDocument;
    if (!ownerDocument || typeof ownerDocument.getElementById !== "function") return "";
    const root = element && typeof element.getRootNode === "function"
      ? element.getRootNode()
      : ownerDocument;
    return normalizeText(ids.map((id) => {
      let referenced = null;
      if (root && typeof root.getElementById === "function") {
        referenced = root.getElementById(id);
      } else if (root && typeof root.querySelector === "function" &&
          globalThis.CSS && typeof globalThis.CSS.escape === "function") {
        referenced = root.querySelector("#" + globalThis.CSS.escape(id));
      }
      if (!referenced) referenced = ownerDocument.getElementById(id);
      return referenced ? (referenced.textContent || "") : "";
    }).join(" "));
  }
  function hasRecognisedPanelHeading(element, allowBareGemini = true) {
    const patterns = allowBareGemini
      ? PANEL_HEADING_PATTERNS
      : PANEL_HEADING_PATTERNS.filter((pattern) => pattern.source !== "^Gemini\\s*$");
    const labelledHeading = referencedText(element, "aria-labelledby");
    if (matchesAny(labelledHeading, patterns)) return true;
    const heading = element && typeof element.querySelector === "function"
      ? element.querySelector("h1, h2, h3, h4, [role='heading']")
      : null;
    if (matchesAny(heading && heading.textContent, patterns)) return true;
    // A generic container must expose a real heading or ARIA reference.
    // Guessing from its first sentence can hide ordinary user-written content.
    return false;
  }
  function isPanelLike(element) {
    const tag = String(element && element.tagName || "").toLowerCase();
    const role = String(readAttribute(element, "role") || "").toLowerCase();
    return PANEL_ROLES.has(role) || Boolean(readAttribute(element, "aria-labelledby")) ||
      ((tag === "section" || tag === "article" || tag === "aside") && hasRecognisedPanelHeading(element)) ||
      (tag === "div" && hasRecognisedPanelHeading(element, false));
  }
  function elementText(element) {
    const labelledBy = referencedText(element, "aria-labelledby");
    if (labelledBy) {
      return isPanelLike(element) ? normalizeText(labelledBy + " " + (element.textContent || "")) : labelledBy;
    }
    const ariaLabel = normalizeText(readAttribute(element, "aria-label"));
    if (ariaLabel) return ariaLabel;
    if (isInteractive(element) || isPanelLike(element)) {
      const visibleText = normalizeText(element.textContent);
      if (visibleText) {
        const heading = isPanelLike(element) && typeof element.querySelector === "function"
          ? element.querySelector("h1, h2, h3, h4, [role='heading']")
          : null;
        const headingText = normalizeText(heading && heading.textContent);
        if (!headingText) return visibleText;
        const contentAfterHeading = visibleText.startsWith(headingText)
          ? visibleText.slice(headingText.length)
          : visibleText;
        return normalizeText(headingText + " " + contentAfterHeading);
      }
    }
    const describedBy = referencedText(element, "aria-describedby");
    if (describedBy) return describedBy;
    // Tooltip/title values are fallback names for icon-only controls. They do
    // not override a real accessible name or ordinary visible control text.
    for (const name of LABEL_ATTRIBUTES) {
      if (name === "aria-label") continue;
      const value = normalizeText(readAttribute(element, name));
      if (value) return value;
    }
    return "";
  }
  function isSearchAiOverviewMarker(element, context) {
    if (serviceFor(context) !== "search") return false;
    const asyncType = String(readAttribute(element, "data-async-type") || "").toLowerCase();
    const id = String(readAttribute(element, "id") || element && element.id || "");
    return asyncType === "folsrch" || /^folsrch/i.test(id);
  }

  function isAiModeSearchLink(element, context) {
    if (serviceFor(context) !== "search") return false;
    const host = hostnameOf(context);
    const href = readAttribute(element, "href") || element && element.href;
    if (!href || !host) return false;
    try {
      const target = new URL(String(href), "https://" + host + "/");
      return target.protocol === "https:" &&
        target.hostname.toLowerCase().replace(/^www\./, "") === host &&
        (target.searchParams.get("udm") === "50" || /^\/ai\/?$/.test(target.pathname));
    } catch {
      return false;
    }
  }

  function featureFor(element, context) {
    const host = hostnameOf(context);
    const service = serviceFor(context);
    const role = String(readAttribute(element, "role") || "").toLowerCase();
    const text = elementText(element);

    if (matchesAny(text, WORKSPACE_AGENT_PATTERNS)) return "workspaceAgent";
    if (service === "search") {
      if (isSearchAiOverviewMarker(element, context) || matchesAny(text, SEARCH_AI_OVERVIEW_PATTERNS)) return "overview";
      if (isAiModeSearchLink(element, context)) return "aimode";
      if (/Try\s+it\s+on|Virtual\s+try[- ]?on/i.test(text)) return "searchTryOn";
      if (/AI\s+Mode/i.test(text)) return "aimode";
      if (/AI\s+Overview|AI[-\s]+answer|AI[-\s]+response/i.test(text)) return "overview";
      if (/Personal\s+Intelligence/i.test(text)) return "searchPersonal";
    }
    if (service === "shopping") {
      if (/Try\s+it\s+on|Virtual\s+try[- ]?on/i.test(text)) return "shoppingTryOn";
    }
    if (service === "gmail") {
      if (/Help\s+me\s+schedule/i.test(text)) return "gmailSchedule";
      if (matchesAny(text, GMAIL_INBOX_PATTERNS) || /AI\s+Overview|email\s+summary|conversation\s+summary|search\s+summary|suggested\s+repl|suggest\s+a\s+reply/i.test(text)) return "gmailInbox";
      if (/Gmail\s+Live|Talk\s+to\s+(?:Gmail|your\s+inbox)|Voice\s+in\s+Gmail/i.test(text)) return "gmailVoice";
      if (/Help\s+me\s+write|Proofread|Suggested\s+repl|Suggest\s+a\s+reply|Describe\s+your\s+change/i.test(text)) return "compose";
    }
    if (service === "drive") {
      if (/Audio\s+Overview|Create\s+audio\s+overview/i.test(text)) return "driveAudio";
      if (/Catch\s+me\s+up|Catch[-\s]?up/i.test(text)) return "driveCatchup";
      if (/Organize\s+my\s+files|File\s+organization/i.test(text)) return "driveOrganize";
      if (/AI\s+Overview|File\s+summary|Folder\s+summary|Summari[sz]e.*(?:file|folder|document|drive)/i.test(text)) return "driveOverview";
      if (/menuitem/.test(role) && /Gemini|AI/i.test(text)) return "drivemenu";
      if (/Ask\s+Gemini/i.test(text)) return "drivechip";
    }
    if (service === "docs") {
      if (/Listen\s+to|Generate\s+audio|Audio\s+generation/i.test(text)) return "listen";
      if (/AI\s+summary|Summari[sz]e\s+(?:a\s+|this\s+)?document|Create\s+personalized\s+documents?/i.test(text)) return "docsCreate";
      if (/Write\s+and\s+edit|Describe\s+your\s+change/i.test(text)) return "bottombar";
      if (/Refine/i.test(text)) return "refine";
      if (/menuitem/.test(role) && /Gemini|AI|Proofread/i.test(text)) return "menus";
      if (/Generate|Create|Google\s+Pics|image/i.test(text) && /AI|Gemini|image|Google\s+Pics/i.test(text)) return "docsCreate";
      if (/Help\s+me\s+write|Proofread|AI\s+editing/i.test(text)) return "bottombar";
    }
    if (service === "sheets") {
      if (/Canvas/i.test(text)) return "sheetsCanvas";
      if (/AI\s+function|Insert\s+AI\s+column|AI\s+column/i.test(text)) return "sheetsFunction";
      if (/Fill.*Gemini|Enhanced\s+Smart\s+Fill/i.test(text)) return "sheetsFill";
      if (/Analy[sz]e|AI\s+analysis|Analysis\s+suggestions|Generate\s+insights/i.test(text)) return "sheetsAnalyze";
      if (/Help\s+me\s+write|Listen\s+to|Generate\s+audio/i.test(text)) return "bottombar";
    }
    if (service === "slides") {
      if (/Turn\s+into\s+video|Generate\s+video/i.test(text)) return "slidesVideo";
      if (/image|Google\s+Pics|background/i.test(text)) return "slidesImages";
      if (/Generate|Create|slide|presentation/i.test(text)) return "sidetools";
    }
    if (service === "meet") {
      if (/Speech\s+translation|Translate\s+speech|Translated\s+captions/i.test(text)) return "meetTranslation";
      if (/Generate\s+(?:a\s+)?background/i.test(text)) return "meetBackground";
      if (/Studio\s+(?:sound|look|lighting)/i.test(text)) return "meetStudioEffects";
      if (/Adaptive\s+audio/i.test(text)) return "meetAdaptiveAudio";
      if (/Ask\s+Gemini/i.test(text)) return "meetAsk";
      if (/Take\s+notes|meeting\s+notes|Meeting\s+summary|Summary\s+so\s+far/i.test(text)) return "meetNotes";
    }
    if (service === "chat") {
      if (/Ask\s+Gemini|Gemini\s+in\s+Chat/i.test(text)) return "chatAsk";
      if (matchesAny(text, CHAT_RECAP_PATTERNS) || /Summari[sz]e.*(?:conversation|space|chat|unread)|AI\s+Overview|action\s+items|answer\s+questions/i.test(text)) return "chatSummaries";
      if (/Summari[sz]e.*file/i.test(text)) return "chatFiles";
      if (/Automatic\s+translation|Translate\s+(?:messages|conversation)/i.test(text)) return "chatTranslation";
      return "chatGemini";
    }
    if (service === "keep") return "keepVoice";
    if (service === "forms") {
      if (/Generate\s+questions?/i.test(text)) return "formsGenerateQuestions";
      if (/Summari[sz]e\s+responses?/i.test(text)) return "formsSummarize";
      return "formsGemini";
    }
    if (service === "youtube") {
      if (/Ask\s+YouTube|Ask\s+AI/i.test(text)) return "youtubeAsk";
      if (/summari[sz]e|video\s+summary/i.test(text)) return "youtubeSummary";
      if (/dubb/i.test(text)) return "youtubeDubbing";
    }
    if (service === "youtubeStudio") {
      if (/Ask\s+Studio|Channel\s+assistant|Catch[-\s]?up|Inspiration|Brainstorm/i.test(text)) return "studioAssistant";
      if (/thumbnail|title|asset/i.test(text)) return "studioAssets";
      if (/dubb/i.test(text)) return "youtubeDubbing";
    }
    if (service === "maps") {
      if (/Ask\s+Maps/i.test(text)) return "mapsAsk";
      if (/Gemini|navigation/i.test(text)) return "mapsNavigation";
    }
    if (service === "photos") {
      if (/Ask\s+Photos/i.test(text)) return "photosAsk";
      if (/Photo\s+to\s+video|Photo\s+remix|Video\s+remix|Magic\s+Editor|Reimagine|AI\s+(?:create|edit|enhance)/i.test(text)) return "photosCreate";
    }
    if (service === "calendar") return "calendarGemini";
    if (service === "colab") return "colabAI";
    if (service === "ccApp") return "ccApp";
    if (service === "voice") return "voiceNotes";
    if (service === "workspaceStudio") return "workspaceStudioAI";
    if (service === "flowApp") return "flowApp";
    if (service === "flowMusicApp") return "flowMusicApp";
    if (service === "projectGenieApp") return "projectGenieApp";
    if (service === "staxApp") return "staxApp";
    if (service === "learnYourWayApp") return "learnYourWayApp";
    if (service === "vantageApp") return "vantageApp";
    if (service === "pillowfortApp") return "pillowfortApp";
    if (service === "tabletopApp") return "tabletopApp";
    if (service === "discoApp") return "discoApp";
    if (service === "playgroundApp") return "playgroundApp";
    if (service === "puttyApp") return "puttyApp";
    if (service === "labsScienceApp") return "labsScienceApp";
    if (service === "stitchLoopApp") return "stitchLoopApp";
    if (service === "vids") {
      if (/AI avatars?|AI voice[-\s]?overs?|Slides to Vids/i.test(text)) return "vidsVoice";
      if (/images?|background|music/i.test(text)) return "vidsMedia";
      return "vidsVideo";
    }
    if (service === "ads") return "adsCreate";
    if (service === "cloud") return "cloudAssist";
    if (service === "developers") return "developerAI";
    if (service === "analytics") return "analyticsAI";
    if (/Gemini.*side\s+panel|side\s+panel.*Gemini|Side\s+Panel\s+Chat/i.test(text)) return "panel";
    if (/Ask\s+Gemini/i.test(text)) return "askbutton";
    if (/Gemini|Side\s+Panel\s+Chat|AI\s+Inbox|AI\s+assistant|AI\s+panel/i.test(text) && isPanelLike(element)) return "panel";
    if (/menuitem/.test(role) && /Gemini|AI/i.test(text)) return "menus";
    if (matchesAny(text, GLOBAL_AI_PATTERNS)) return "otherAI";
    if (matchesAny(text, patternsForService(service))) return "otherAI";
    return null;
  }

  function featureEnabled(element, context, settings) {
    if (!settings || !settings.features) return true;
    const feature = featureFor(element, context);
    // Unknown but recognisably AI-labelled controls remain hidden by default.
    return feature ? settings.features[feature] !== false : true;
  }

  function shouldHideElement(element, context, settings = {}) {
    if (!element || typeof element !== "object" || settings.paused === true) return false;
    const service = serviceFor(context);
    if (settings.services && settings.services[service] === false) return false;
    const text = elementText(element);
    const searchOverviewMarker = isSearchAiOverviewMarker(element, context);
    const aiModeSearchLink = isAiModeSearchLink(element, context);
    if (!text && !searchOverviewMarker && !aiModeSearchLink) return false;
    const patterns = service === "calendar"
      ? patternsForService(service)
      : GLOBAL_AI_PATTERNS.concat(patternsForService(service), PROMOTION_PATTERNS);
    const eligible = searchOverviewMarker || aiModeSearchLink || isInteractive(element) || isPanelLike(element) ||
      LABEL_ATTRIBUTES.some((name) => Boolean(readAttribute(element, name))) ||
      REFERENCE_LABEL_ATTRIBUTES.some((name) => Boolean(readAttribute(element, name)));
    if (!eligible || (!searchOverviewMarker && !aiModeSearchLink && !matchesAny(text, patterns))) return false;
    if (!featureEnabled(element, context, settings)) return false;
    if (service === "calendar" && !isInteractive(element) && !isPanelLike(element)) return false;
    return true;
  }

  function shouldHidePage(context, settings = {}) {
    if (settings.paused === true) return false;
    const service = serviceFor(context);
    if (settings.services && settings.services[service] === false) return false;
    const wholePageFeature = {
      geminiApp: "geminiApp",
      notebooklmApp: "notebooklmApp",
      aiStudioApp: "aiStudioApp",
      labsApp: "labsApp",
      pomelliApp: "pomelliApp",
      stitchApp: "stitchApp",
      opalApp: "opalApp",
      julesApp: "julesApp",
      firebaseStudioApp: "firebaseStudioApp",
      flowApp: "flowApp",
      flowMusicApp: "flowMusicApp",
      projectGenieApp: "projectGenieApp",
      staxApp: "staxApp",
      learnYourWayApp: "learnYourWayApp",
      vantageApp: "vantageApp",
      pillowfortApp: "pillowfortApp",
      tabletopApp: "tabletopApp",
      discoApp: "discoApp",
      playgroundApp: "playgroundApp",
      puttyApp: "puttyApp",
      labsScienceApp: "labsScienceApp",
      stitchLoopApp: "stitchLoopApp",
      ccApp: "ccApp"
    }[service];
    return Boolean(wholePageFeature && (!settings.features || settings.features[wholePageFeature] !== false));
  }

  const api = Object.freeze({
    labelAttributes: LABEL_ATTRIBUTES,
    serviceFor,
    shouldHideElement,
    shouldHidePage
  });
  root.HideGeminiMatcher = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(globalThis);

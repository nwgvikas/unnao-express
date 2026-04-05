"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { Eye, MessageCircle, Share2, ThumbsUp } from "lucide-react";

type FeedItem = {
  pin: string;
  category?: string;
  /** Shown in the top badge instead of PIN when the API sends a sub category. */
  subCategory?: string;
  title: string;
  author: string;
  summary: string;
  featured: boolean;
  mediaType?: "youtube" | "image";
  mediaSrc?: string;
  /** Image URL when the post has a picture (shown even if `mediaType` is youtube). */
  imageSrc?: string;
};

const POSTS_API_URL =
  process.env.NEXT_PUBLIC_POSTS_API_URL ?? "http://127.0.0.1:8000/api/posts";

function postsApiOrigin(url: string): string {
  try {
    return new URL(url).origin;
  } catch {
    return "http://127.0.0.1:8000";
  }
}

const POSTS_API_ORIGIN = postsApiOrigin(POSTS_API_URL);

/** Post images live under `/storage/posts/` on the API host (override if CDN). */
const POSTS_STORAGE_BASE =
  process.env.NEXT_PUBLIC_POSTS_STORAGE_BASE_URL?.replace(/\/+$/, "") ??
  `${POSTS_API_ORIGIN}/storage/posts`;

function stripHtml(html: string): string {
  return html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

function toYouTubeEmbed(url: string): string | null {
  try {
    const u = new URL(url, "http://localhost");
    if (u.hostname.includes("youtu.be")) {
      const id = u.pathname.replace(/^\//, "").split("/")[0];
      return id
        ? `https://www.youtube-nocookie.com/embed/${id}?modestbranding=1&rel=0`
        : null;
    }
    if (u.hostname.includes("youtube.com")) {
      const v = u.searchParams.get("v");
      if (v) {
        return `https://www.youtube-nocookie.com/embed/${v}?modestbranding=1&rel=0`;
      }
      const parts = u.pathname.split("/").filter(Boolean);
      const idx = parts.indexOf("embed");
      if (idx >= 0 && parts[idx + 1]) {
        return `https://www.youtube-nocookie.com/embed/${parts[idx + 1]}?modestbranding=1&rel=0`;
      }
    }
  } catch {
    /* ignore */
  }
  return null;
}

function resolvePostImageUrl(pathOrUrl: string, apiOrigin: string): string {
  const t = pathOrUrl.trim();
  if (!t) return t;
  if (/^https?:\/\//i.test(t)) return t;
  const path = t.replace(/^\/+/, "");
  // Already full path from storage root
  if (path.startsWith("storage/posts/") || path === "storage/posts") {
    return `${apiOrigin}/${path}`;
  }
  // API often returns `posts/filename.jpg` — only one `posts` in URL: /storage/posts/...
  if (path.startsWith("posts/") || path === "posts") {
    return `${apiOrigin}/storage/${path}`;
  }
  return `${POSTS_STORAGE_BASE}/${path}`;
}

function parseApiPostsPayload(json: unknown): unknown[] {
  if (Array.isArray(json)) return json;
  if (json && typeof json === "object") {
    const o = json as Record<string, unknown>;
    if (Array.isArray(o.data)) return o.data;
    if (Array.isArray(o.posts)) return o.posts;
    if (Array.isArray(o.results)) return o.results;
    if (Array.isArray(o.items)) return o.items;
  }
  return [];
}

function extractFirstImgFromHtml(html: string): string | undefined {
  if (!html) return undefined;
  const m = html.match(/<img[^>]+src\s*=\s*["']([^"']+)["']/i);
  return m?.[1]?.trim() || undefined;
}

function coerceImageUrlFromUnknown(val: unknown): string | undefined {
  if (typeof val === "string") {
    const t = val.trim();
    return t || undefined;
  }
  if (Array.isArray(val)) {
    for (const item of val) {
      const s = coerceImageUrlFromUnknown(item);
      if (s) return s;
    }
    return undefined;
  }
  if (val && typeof val === "object") {
    const o = val as Record<string, unknown>;
    const nested = o.url ?? o.src ?? o.path ?? o.file ?? o.uri ?? o.href ?? o.link;
    return coerceImageUrlFromUnknown(nested);
  }
  return undefined;
}

function pickCategory(raw: Record<string, unknown>): string | undefined {
  const candidates: unknown[] = [
    raw.category_name,
    raw.category_title,
    raw.parent_category_name,
    raw.main_category,
    raw.cat_name,
    raw.Category,
    raw.category,
  ];
  for (const c of candidates) {
    if (typeof c === "string" && c.trim()) return c.trim();
    if (typeof c === "number") return String(c);
    if (c && typeof c === "object") {
      const o = c as Record<string, unknown>;
      const name = o.name ?? o.title ?? o.label;
      if (typeof name === "string" && name.trim()) return name.trim();
      const slug = o.slug;
      if (typeof slug === "string" && slug.trim()) return slug.trim();
    }
  }
  const nested = raw.category_data;
  if (nested && typeof nested === "object") {
    const o = nested as Record<string, unknown>;
    const name = o.name ?? o.title ?? o.label;
    if (typeof name === "string" && name.trim()) return name.trim();
  }
  return undefined;
}

function pickSubCategory(raw: Record<string, unknown>): string | undefined {
  const candidates: unknown[] = [
    raw.sub_category_name,
    raw.subcategory_name,
    raw.sub_category_title,
    raw.subcategory,
    raw.sub_category,
    raw.subCategory,
    raw.sub_cat,
  ];
  for (const c of candidates) {
    if (typeof c === "string" && c.trim()) return c.trim();
    if (typeof c === "number") return String(c);
    if (c && typeof c === "object") {
      const o = c as Record<string, unknown>;
      const name = o.name ?? o.title ?? o.label ?? o.slug;
      if (typeof name === "string" && name.trim()) return name.trim();
    }
  }
  const nested = raw.subcategory_data ?? raw.sub_category_data;
  if (nested && typeof nested === "object") {
    const o = nested as Record<string, unknown>;
    const name = o.name ?? o.title ?? o.label;
    if (typeof name === "string" && name.trim()) return name.trim();
  }
  return undefined;
}

function pickImageSource(raw: Record<string, unknown>, bodyHtml: string): string | undefined {
  const keys = [
    "image_url",
    "image",
    "thumbnail",
    "cover_image",
    "photo",
    "featured_image",
    "banner",
    "picture",
    "media_url",
    "photo_url",
    "hero_image",
    "cover",
    "images",
    "image_urls",
    "attachments",
    "media",
  ] as const;
  for (const k of keys) {
    const s = coerceImageUrlFromUnknown(raw[k]);
    if (s) return s;
  }
  return extractFirstImgFromHtml(bodyHtml);
}

function mapApiRowToFeedItem(
  raw: Record<string, unknown>,
  index: number,
  apiOrigin: string,
): FeedItem | null {
  const idVal = raw.id ?? raw.post_id ?? raw.uuid ?? index;
  const pin = String(raw.pin ?? raw.pin_code ?? raw.pincode ?? idVal ?? index);
  const title = String(raw.title ?? raw.headline ?? raw.name ?? "").trim();
  if (!title) return null;

  const body = String(
    raw.summary ??
      raw.excerpt ??
      raw.description ??
      raw.body ??
      raw.content ??
      "",
  );
  const summary = stripHtml(body) || "Read more...";

  const authorName = String(
    raw.author ?? raw.author_name ?? raw.writer ?? raw.created_by ?? "Desk",
  );
  const dateRaw = raw.published_at ?? raw.created_at ?? raw.updated_at ?? raw.date ?? "";
  const author = dateRaw ? `${authorName} · ${String(dateRaw)}` : authorName;

  const featured = Boolean(
    raw.featured ?? raw.is_featured ?? raw.is_headline ?? (index === 0),
  );

  const postType = String(raw.post_type ?? raw.type ?? "").toLowerCase();
  const youtubeField = raw.youtube_url ?? raw.video_url ?? raw.youtube ?? raw.embed_url;
  const imageSourceRaw = pickImageSource(raw, body);
  const imageResolved = imageSourceRaw ? resolvePostImageUrl(imageSourceRaw, apiOrigin) : undefined;

  let mediaType: "youtube" | "image" | undefined;
  let mediaSrc: string | undefined;

  if (
    postType.includes("youtube") ||
    postType === "video" ||
    (typeof youtubeField === "string" && youtubeField.includes("youtube"))
  ) {
    if (typeof youtubeField === "string" && youtubeField) {
      const embed = toYouTubeEmbed(youtubeField);
      if (embed) {
        mediaType = "youtube";
        mediaSrc = embed;
      }
    }
  }

  if (!mediaType && postType.includes("image") && imageResolved) {
    mediaType = "image";
    mediaSrc = imageResolved;
  }

  if (!mediaType && imageResolved) {
    mediaType = "image";
    mediaSrc = imageResolved;
  }

  if (!mediaType && typeof youtubeField === "string" && youtubeField) {
    const embed = toYouTubeEmbed(youtubeField);
    if (embed) {
      mediaType = "youtube";
      mediaSrc = embed;
    }
  }

  const imageSrcForCard =
    mediaType === "youtube" && imageResolved
      ? imageResolved
      : undefined;

  const subCategory = pickSubCategory(raw);
  const category = pickCategory(raw);

  return {
    pin,
    ...(category ? { category } : {}),
    ...(subCategory ? { subCategory } : {}),
    title,
    author,
    summary,
    featured,
    ...(mediaType && mediaSrc ? { mediaType, mediaSrc } : {}),
    ...(imageSrcForCard ? { imageSrc: imageSrcForCard } : {}),
  };
}

const YOUR_PIN_FALLBACK: FeedItem[] = [
  {
    pin: "110085",
    category: "National",
    subCategory: "Crime & Courts",
    title: "दिल्ली CBI कोर्ट ने रिश्वत मामले में पूर्व सब-इंस्पेक्टर को 3 साल की सजा",
    author: "PS Pramod Sharma · Mar 23, 2026 16:50:00",
    summary:
      "New Delhi, Delhi: दिल्ली पुलिस के पूर्व सब-इंस्पेक्टर जगपाल सिंह देवलगन को रिश्वत लेने के मामले में दोषी ठहराते हुए 3 साल की सजा...",
    featured: true,
  },
  {
    pin: "201304",
    category: "Politics",
    subCategory: "State Govt",
    title: "भजनलाल शर्मा ने गैस आपूर्ति पर आश्वस्त किया, कालाबाज़ारी रोकने के निर्देश दिए",
    author: "AM Asheesh Maheshwari · Mar 23, 2026 17:02:45",
    summary:
      "Noida, Uttar Pradesh: मुख्यमंत्री ने गैस, पेट्रोल, डीज़ल और उर्वरक की निर्बाध आपूर्ति पर भरोसा दिलाया और जमाखोरी पर सख्त कार्रवाई के निर्देश दिए।",
    featured: false,
  },
  {
    pin: "201304",
    category: "Politics",
    subCategory: "Assembly",
    title: "हिमाचल विधानसभा सत्र पर जय राम ठाकुर का बयान",
    author: "SS Sanjay Sharma · Mar 23, 2026 16:47:20",
    summary:
      "Noida, Uttar Pradesh: हिमाचल प्रदेश विधानसभा सत्र को लेकर विपक्ष के नेता जय राम ठाकुर का बयान सामने आया।",
    featured: false,
  },
  {
    pin: "201301",
    category: "Business",
    subCategory: "Startups",
    title: "नोएडा सेक्टर 62 में स्टार्टअप मीटअप की वीडियो झलकियां",
    author: "City Reporter · Mar 24, 2026 09:15:00",
    summary:
      "इवेंट की मुख्य झलकियां और स्टार्टअप फाउंडर्स के छोटे इंटरव्यू इस वीडियो में देखें।",
    featured: false,
    mediaType: "youtube",
    mediaSrc: "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?modestbranding=1&rel=0",
  },
  {
    pin: "201301",
    category: "City",
    subCategory: "Civic",
    title: "सिटी सेंटर में सफाई अभियान की तस्वीरें",
    author: "Local Desk · Mar 24, 2026 08:45:00",
    summary:
      "सुबह चलाए गए सफाई अभियान में स्थानीय निवासियों और प्रशासन ने मिलकर हिस्सा लिया।",
    featured: false,
    mediaType: "image",
    mediaSrc: "/window.svg",
  },
];

const BREAKING_FALLBACK_ITEMS = [
  "नोएडा सेक्टर 62 स्टार्टअप मीटअप की वीडियो झलकियां लाइव हैं",
  "दिल्ली CBI कोर्ट फैसला अपडेट",
  "स्थानीय ट्रैफिक और शहर की ताजा खबरें लगातार अपडेट हो रही हैं",
];

export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeFeed, setActiveFeed] = useState("yourPin");
  const [expandedNews, setExpandedNews] = useState<Record<string, boolean>>({});
  const [shareBaseUrl, setShareBaseUrl] = useState("https://unnaoexpress.local");
  const [selectedLanguage, setSelectedLanguage] = useState("en");
  const [commentModalOpen, setCommentModalOpen] = useState(false);
  const [commentModalFor, setCommentModalFor] = useState<{ pin: string; title: string } | null>(null);
  const [commentName, setCommentName] = useState("");
  const [commentMobile, setCommentMobile] = useState("");
  const [commentText, setCommentText] = useState("");
  const [commentError, setCommentError] = useState<string | null>(null);
  const originalPageUrlRef = useRef<string>("");
  const commentOpenTimerRef = useRef<number | null>(null);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [yourPinNews, setYourPinNews] = useState<FeedItem[]>(YOUR_PIN_FALLBACK);
  const [yourPinLoading, setYourPinLoading] = useState(false);
  const [yourPinApiError, setYourPinApiError] = useState<string | null>(null);
  const [openTopCityCategory, setOpenTopCityCategory] = useState<string | null>(null);

  const trendingNews: FeedItem[] = [
    {
      pin: "201304",
      title: "टोंक के कुंडेर आयुर्वेद अस्पताल में भीषण आग, नुकसान भारी, जान सुरक्षित",
      author: "AM Asheesh Maheshwari · Mar 23, 2026 17:03:22",
      summary:
        "Noida, Uttar Pradesh: अस्पताल में आग लगने से दवाइयां और फर्नीचर को नुकसान पहुंचा, लेकिन किसी प्रकार की जनहानि नहीं हुई।",
      featured: true,
    },
    {
      pin: "201304",
      title: "हिमाचल प्रदेश के मुख्यमंत्री सुखविंदर सिंह सुखू विधानसभा सत्र पर बयान दे रहे हैं",
      author: "SS Sanjay Sharma · Mar 23, 2026 16:46:28",
      summary: "SHIMLA: विधानसभा सत्र को लेकर प्रदेश सरकार का पक्ष रखा गया।",
      featured: false,
    },
  ];
  const followingNews: FeedItem[] = [
    {
      pin: "110085",
      title: "दिल्ली ट्रैफिक अपडेट: आउटर रिंग रोड पर सुबह से भारी जाम",
      author: "Local Desk · Mar 24, 2026 08:10:00",
      summary: "दफ्तर टाइम में ट्रैफिक अधिक रहने से यात्रियों को देरी का सामना करना पड़ रहा है।",
      featured: true,
    },
    {
      pin: "201301",
      title: "नोएडा सेक्टर 62 में स्टार्टअप मीटअप आज शाम 6 बजे",
      author: "City Reporter · Mar 24, 2026 07:50:00",
      summary: "टेक कम्युनिटी और एंटरप्रेन्योर्स के लिए नेटवर्किंग इवेंट आयोजित होगा।",
      featured: false,
    },
  ];
  const feedItems =
    activeFeed === "trending"
      ? trendingNews
      : activeFeed === "following"
        ? followingNews
        : yourPinNews;

  /** Top Cities sidebar: category groups; click category to open sub categories. */
  const topCitiesCategoryGroups = useMemo(() => {
    const groupMap = new Map<string, Set<string>>();
    for (const item of yourPinNews) {
      const cat = item.category?.trim();
      const sub = item.subCategory?.trim();
      if (!cat && !sub) continue;
      const category = cat || "—";
      if (!groupMap.has(category)) {
        groupMap.set(category, new Set<string>());
      }
      if (sub) {
        groupMap.get(category)?.add(sub);
      }
    }

    const groups = Array.from(groupMap.entries()).map(([category, subSet]) => {
      const subCategories = Array.from(subSet).sort((a, b) =>
        a.localeCompare(b, undefined, { sensitivity: "base" }),
      );
      return {
        key: category,
        category,
        subCategories,
      };
    });

    groups.sort((a, b) => a.category.localeCompare(b.category, undefined, { sensitivity: "base" }));
    return groups;
  }, [yourPinNews]);

  useEffect(() => {
    if (topCitiesCategoryGroups.length === 0) {
      setOpenTopCityCategory(null);
      return;
    }
    const stillExists = topCitiesCategoryGroups.some((g) => g.category === openTopCityCategory);
    if (!stillExists) {
      setOpenTopCityCategory(topCitiesCategoryGroups[0].category);
    }
  }, [topCitiesCategoryGroups, openTopCityCategory]);

  const breakingTickerText = useMemo(() => {
    const uniqueTitles = new Set<string>();
    const items: string[] = [];
    for (const item of yourPinNews) {
      const title = item.title?.trim();
      if (!title || uniqueTitles.has(title)) continue;
      uniqueTitles.add(title);
      items.push(title);
      if (items.length >= 8) break;
    }
    const tickerItems = items.length > 0 ? items : BREAKING_FALLBACK_ITEMS;
    return tickerItems.join(" · ");
  }, [yourPinNews]);

  useEffect(() => {
    const tab = new URLSearchParams(window.location.search).get("tab");
    if (tab === "yourPin" || tab === "trending" || tab === "following") {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setActiveFeed(tab);
    }
    originalPageUrlRef.current = window.location.href;
    setShareBaseUrl(window.location.origin + window.location.pathname);
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadYourPinPosts() {
      setYourPinLoading(true);
      setYourPinApiError(null);
      try {
        const res = await fetch(POSTS_API_URL, {
          credentials: "omit",
          headers: { Accept: "application/json" },
        });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const json: unknown = await res.json();
        const rows = parseApiPostsPayload(json);
        const mapped = rows
          .map((row, i) =>
            row && typeof row === "object"
              ? mapApiRowToFeedItem(row as Record<string, unknown>, i, POSTS_API_ORIGIN)
              : null,
          )
          .filter((x): x is FeedItem => x !== null);
        if (!cancelled && mapped.length > 0) {
          setYourPinNews(mapped);
        }
      } catch (e) {
        if (!cancelled) {
          setYourPinApiError(e instanceof Error ? e.message : "Failed to load posts");
        }
      } finally {
        if (!cancelled) {
          setYourPinLoading(false);
        }
      }
    }
    void loadYourPinPosts();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    function onScroll() {
      const isMobile = window.matchMedia("(max-width: 640px)").matches;
      const threshold = isMobile ? 250 : 600;
      const scrollPos = window.scrollY || document.documentElement.scrollTop || 0;
      setShowBackToTop(scrollPos > threshold);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  function handleFeedChange(tab: "yourPin" | "trending" | "following") {
    setActiveFeed(tab);
    const params = new URLSearchParams(window.location.search);
    params.set("tab", tab);
    const nextUrl = `${window.location.pathname}?${params.toString()}`;
    window.history.replaceState({}, "", nextUrl);
  }

  function getNewsKey(news: FeedItem) {
    return `${news.pin}-${news.category ?? ""}-${news.subCategory ?? ""}-${news.title}`;
  }

  function getTruncatedSummary(text: string, maxLength = 140) {
    if (text.length <= maxLength) return text;
    return `${text.slice(0, maxLength).trimEnd()}...`;
  }

  function handleLanguageChange(lang: string) {
    setSelectedLanguage(lang);
    const originalUrl = originalPageUrlRef.current || window.location.href;
    if (lang === "en") {
      window.location.href = originalUrl;
      return;
    }
    const translateUrl = `https://translate.google.com/translate?sl=auto&tl=${lang}&u=${encodeURIComponent(originalUrl)}`;
    window.location.href = translateUrl;
  }

  function openCommentModal(news: FeedItem) {
    if (
      commentModalOpen &&
      commentModalFor &&
      commentModalFor.pin === news.pin &&
      commentModalFor.title === news.title
    ) {
      return;
    }
    setCommentModalFor({ pin: news.pin, title: news.title });
    setCommentModalOpen(true);
    setCommentName("");
    setCommentMobile("");
    setCommentText("");
    setCommentError(null);
  }

  function closeCommentModal() {
    if (commentOpenTimerRef.current) {
      window.clearTimeout(commentOpenTimerRef.current);
      commentOpenTimerRef.current = null;
    }
    setCommentModalOpen(false);
    setCommentModalFor(null);
    setCommentError(null);
  }

  function requestOpenCommentModal(news: FeedItem) {
    // Delay for smoother UX (mobile especially).
    if (commentOpenTimerRef.current) {
      window.clearTimeout(commentOpenTimerRef.current);
      commentOpenTimerRef.current = null;
    }
    commentOpenTimerRef.current = window.setTimeout(() => {
      openCommentModal(news);
    }, 300);
  }

  function handleCommentSubmit(e: FormEvent) {
    e.preventDefault();

    const digitsOnlyMobile = commentMobile.replace(/\D/g, "");
    if (digitsOnlyMobile.length < 10) {
      setCommentError("कृपया सही Mobile Number डालें।");
      return;
    }
    if (commentName.trim().length < 2) {
      setCommentError("कृपया अपना Name डालें।");
      return;
    }
    if (commentText.trim().length < 2) {
      setCommentError("कृपया Comment लिखें।");
      return;
    }

    // UI-only for now: close modal. (Backend submit can be added later.)
    closeCommentModal();
  }

  useEffect(() => {
    if (!commentModalOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") closeCommentModal();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [commentModalOpen]);

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-100 via-blue-50/40 to-slate-100">
      <header className="sticky top-0 z-50 border-b border-white/10 bg-[#003049]/95 shadow-sm backdrop-blur">
        <div className="mx-auto max-w-7xl px-4 py-2 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-3 text-white">
            <div className="flex items-center gap-2">
              <Image
                src="/unnao-express-logo.png"
                alt="Unnao Express Logo"
                width={42}
                height={42}
                className="rounded-xl"
              />
              <div>
                <div className="text-2xl font-extrabold leading-none tracking-wide">UNNAO EXPRESS</div>
                <small className="text-white/70">201301 · Noida, Gautam Budh Nagar, Uttar</small>
              </div>
            </div>
            <div className="hidden items-center gap-2 md:flex">
              <select
                className="h-9 rounded-md border border-slate-300 bg-white px-2 text-sm text-slate-800"
                value={selectedLanguage}
                onChange={(event) => handleLanguageChange(event.target.value)}
                aria-label="Select translation language"
              >
                <option value="en">Select Language</option>
                <option value="hi">Hindi</option>
                <option value="mr">Marathi</option>
                <option value="ta">Tamil</option>
                <option value="bn">Bengali</option>
              </select>
              <a href="/admin/home" className="rounded-md bg-blue-500 px-3 py-2 text-sm text-white hover:bg-blue-600">
                Log In
              </a>
            </div>
            <button
              type="button"
              className="rounded-md border border-white/60 px-3 py-1.5 text-sm text-white md:hidden"
              onClick={() => setMenuOpen((v) => !v)}
              aria-expanded={menuOpen}
              aria-label="Toggle navigation menu"
            >
              {menuOpen ? "Close" : "Menu"}
            </button>
          </div>
          {menuOpen ? (
            <div className="mt-2 border-t border-white/25 pt-2 md:hidden">
              <div className="grid gap-2">
                <select
                  className="h-9 rounded-md border border-slate-300 bg-white px-2 text-sm text-slate-800"
                  value={selectedLanguage}
                  onChange={(event) => handleLanguageChange(event.target.value)}
                  aria-label="Select translation language"
                >
                  <option value="en">Select Language</option>
                  <option value="hi">Hindi</option>
                  <option value="mr">Marathi</option>
                  <option value="ta">Tamil</option>
                  <option value="bn">Bengali</option>
                </select>
                <a href="/admin/home" className="rounded-md bg-blue-500 px-3 py-2 text-left text-sm text-white">
                  Log In
                </a>
                <Link href="/" className="rounded-md border border-white/60 px-3 py-2 text-left text-sm text-white">
                  Home
                </Link>
                <a
                  href="/admin/home"
                  className="rounded-md border border-white/60 px-3 py-2 text-left text-sm text-white"
                >
                  Dashboard
                </a>
              </div>
            </div>
          ) : null}
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
        <div className="mb-3 flex items-center gap-3 rounded-xl border border-red-100 bg-white/90 p-2 shadow-sm">
          <span className="rounded-lg bg-red-600 px-3 py-1 text-xs font-bold uppercase tracking-wide text-white">
            Breaking
          </span>
          <div className="breaking-ticker-wrapper">
            <div className="breaking-ticker-track">
              <span className="breaking-ticker-item">{breakingTickerText}</span>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
          {/* Left section */}
          <div className="hidden lg:col-span-3 lg:block">
            <div className="grid gap-3">
              <div className="rounded-xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                <div className="p-2">
                  <Link
                    href="/"
                    className="block w-full rounded-md bg-slate-100 px-3 py-2 text-left text-sm font-semibold text-slate-700"
                  >
                    Home
                  </Link>
                  <a
                    href="/admin/home"
                    className="mt-2 block w-full rounded-md px-3 py-2 text-left text-sm font-semibold text-slate-700"
                  >
                    Web Stories
                  </a>
                </div>
              </div>

              <div
                className="rounded-xl bg-gradient-to-b from-blue-700 to-blue-900 text-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                style={{ background: "linear-gradient(180deg,#0054c7,#003d94)" }}
              >
                <div className="p-4">
                  <h5 className="mb-1 text-lg font-bold">Become a News Creator</h5>
                  <p className="mb-3 text-sm text-white/70">Your local stories, Your voice</p>
                  <button className="w-full rounded-md bg-sky-500 px-3 py-2 font-semibold text-white">
                    Join As Creator
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                <div className="p-4 text-center">
                  <small className="font-semibold text-slate-500">Follow us on</small>
                  <div className="mt-2 flex justify-center gap-2">
                    <span
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-[#1877F2] transition hover:bg-[#1877F2] hover:text-white"
                      style={{ width: 28, height: 28 }}
                      aria-label="Facebook"
                      role="img"
                    >
                      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                        <path
                          fill="currentColor"
                          d="M24 12a12 12 0 1 0-13.88 11.86v-8.39H7.08V12h3.04V9.36c0-3 1.79-4.66 4.53-4.66 1.31 0 2.68.23 2.68.23v2.95h-1.51c-1.49 0-1.95.93-1.95 1.87V12h3.32l-.53 3.47h-2.79v8.39A12 12 0 0 0 24 12Z"
                        />
                      </svg>
                    </span>
                    <span
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-[#E1306C] transition hover:bg-[#E1306C] hover:text-white"
                      style={{ width: 28, height: 28 }}
                      aria-label="Instagram"
                      role="img"
                    >
                      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                        <path
                          fill="currentColor"
                          d="M7.75 2h8.5A5.75 5.75 0 0 1 22 7.75v8.5A5.75 5.75 0 0 1 16.25 22h-8.5A5.75 5.75 0 0 1 2 16.25v-8.5A5.75 5.75 0 0 1 7.75 2Zm0 1.8A3.95 3.95 0 0 0 3.8 7.75v8.5a3.95 3.95 0 0 0 3.95 3.95h8.5a3.95 3.95 0 0 0 3.95-3.95v-8.5a3.95 3.95 0 0 0-3.95-3.95h-8.5Zm8.95 1.35a1.15 1.15 0 1 1 0 2.3 1.15 1.15 0 0 1 0-2.3ZM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 1.8a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4Z"
                        />
                      </svg>
                    </span>
                    <span
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-[#0B0F19] transition hover:bg-[#0B0F19] hover:text-white"
                      style={{ width: 28, height: 28 }}
                      aria-label="X"
                      role="img"
                    >
                      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                        <path
                          fill="currentColor"
                          d="M18.9 2H22l-6.77 7.74L23 22h-6.1l-4.78-6.26L6.65 22H3.54l7.24-8.27L1 2h6.26l4.32 5.71L18.9 2Zm-1.07 18h1.69L6.35 3.89H4.54L17.83 20Z"
                        />
                      </svg>
                    </span>
                    <span
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-[#FF0000] transition hover:bg-[#FF0000] hover:text-white"
                      style={{ width: 28, height: 28 }}
                      aria-label="YouTube"
                      role="img"
                    >
                      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                        <path
                          fill="currentColor"
                          d="M21.8 8s.2 1.3.2 4-.2 4-.2 4c-.2 1-1.1 1.8-2.1 2-1.7.4-7.7.4-7.7.4s-6 0-7.7-.4c-1-.2-1.9-1-2.1-2 0 0-.2-1.3-.2-4s.2-4 .2-4c.2-1 1.1-1.8 2.1-2C6 5.6 12 5.6 12 5.6s6 0 7.7.4c1 .2 1.9 1 2.1 2ZM10 15l5-3-5-3v6Z"
                        />
                      </svg>
                    </span>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                <div className="p-4">
                  <small className="font-semibold text-slate-500">Top Cities</small>
                  <p className="mt-1 text-xs leading-snug text-slate-400">
                    Category · Sub category — Your PIN feed
                  </p>
                  <div className="mt-2 grid gap-2">
                    {topCitiesCategoryGroups.length > 0 ? (
                      topCitiesCategoryGroups.map((group) => {
                        const isOpen = openTopCityCategory === group.category;
                        return (
                          <div key={group.key} className="rounded-md border border-slate-100 bg-slate-50 text-left">
                            <button
                              type="button"
                              className="flex w-full items-center justify-between px-2 py-2"
                              onClick={() =>
                                setOpenTopCityCategory((prev) =>
                                  prev === group.category ? null : group.category,
                                )
                              }
                              aria-expanded={isOpen}
                            >
                              <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                                {group.category}
                              </span>
                              <span className="text-xs text-slate-500">{isOpen ? "−" : "+"}</span>
                            </button>
                            {isOpen ? (
                              group.subCategories.length > 0 ? (
                                <div className="border-t border-slate-100 px-2 pb-2 pt-1">
                                  {group.subCategories.map((sub) => (
                                    <div key={`${group.key}-${sub}`} className="py-1 text-sm text-slate-800">
                                      {sub}
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <div className="border-t border-slate-100 px-2 pb-2 pt-1 text-xs text-slate-500">
                                  No sub category
                                </div>
                              )
                            ) : null}
                          </div>
                        );
                      })
                    ) : (
                      <p className="rounded-md bg-slate-100 p-2 text-xs text-slate-500">
                        No category or sub category on current posts.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Middle section */}
          <div className="col-span-12 lg:col-span-6">
            <div className="grid gap-3">
              <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="p-2">
                  <div className="grid place-items-center rounded-lg bg-gradient-to-r from-slate-100 to-blue-50 py-4 text-sm font-semibold text-slate-500">
                    ADVERTISEMENT
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="p-4">
                  <ul className="flex border-b text-sm font-semibold">
                    <li>
                      <button
                        type="button"
                        className={`border-b-2 px-3 py-2 ${activeFeed === "yourPin" ? "border-blue-600 text-blue-700" : "border-transparent text-slate-500"}`}
                        onClick={() => handleFeedChange("yourPin")}
                      >
                        Your PIN
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        className={`border-b-2 px-3 py-2 ${activeFeed === "trending" ? "border-blue-600 text-blue-700" : "border-transparent text-slate-500"}`}
                        onClick={() => handleFeedChange("trending")}
                      >
                        Trending
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        className={`border-b-2 px-3 py-2 ${activeFeed === "following" ? "border-blue-600 text-blue-700" : "border-transparent text-slate-500"}`}
                        onClick={() => handleFeedChange("following")}
                      >
                        Following
                      </button>
                    </li>
                  </ul>

                  {activeFeed === "yourPin" && yourPinLoading ? (
                    <p className="mt-3 text-center text-sm text-slate-500">Loading posts…</p>
                  ) : null}
                  {activeFeed === "yourPin" && yourPinApiError ? (
                    <p className="mt-3 text-center text-xs text-amber-700">
                      Could not load API posts ({yourPinApiError}). Showing sample feed.
                    </p>
                  ) : null}

                  {activeFeed === "yourPin" && yourPinLoading && yourPinNews === YOUR_PIN_FALLBACK ? (
                    <div className="mt-3 grid gap-3">
                      {[0, 1, 2].map((idx) => (
                        <article
                          key={`post-skeleton-${idx}`}
                          className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm"
                        >
                          <div className="animate-pulse">
                            <div className="h-5 w-16 rounded bg-slate-200" />
                            <div className="mt-3 h-8 w-4/5 rounded bg-slate-200" />
                            <div className="mt-3 h-44 w-full rounded-xl bg-slate-200" />
                            <div className="mt-3 h-4 w-2/5 rounded bg-slate-200" />
                            <div className="mt-2 h-4 w-full rounded bg-slate-200" />
                            <div className="mt-1 h-4 w-11/12 rounded bg-slate-200" />
                            <div className="mt-1 h-4 w-3/4 rounded bg-slate-200" />
                          </div>
                        </article>
                      ))}
                    </div>
                  ) : null}

                  {(activeFeed === "yourPin" && yourPinLoading && yourPinNews === YOUR_PIN_FALLBACK
                    ? []
                    : feedItems
                  ).map((news) => (
                    <article
                      key={getNewsKey(news)}
                      className="mt-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                    >
                      {(() => {
                        const newsKey = getNewsKey(news);
                        const isExpanded = expandedNews[newsKey] ?? false;
                        const isLongSummary = news.summary.length > 140;
                        const visibleSummary = isExpanded
                          ? news.summary
                          : getTruncatedSummary(news.summary);

                        return (
                          <>
                            <span className="inline-block rounded-md border bg-slate-100 px-2 py-1 text-xs text-slate-700">
                              {news.subCategory?.trim() || news.pin}
                            </span>
                      {news.featured ? (
                        <div className="mt-2 rounded-2xl bg-gradient-to-r from-lime-500 to-green-600 p-4 text-white">
                          <h2 className="mb-0 text-2xl font-bold leading-tight">{news.title}</h2>
                        </div>
                      ) : (
                        <h3 className="mt-2 text-xl font-semibold leading-tight">{news.title}</h3>
                      )}
                      {(() => {
                        const imgUrl =
                          news.imageSrc ??
                          (news.mediaType === "image" ? news.mediaSrc : undefined);
                        return imgUrl ? (
                          <div className="mt-3 overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={imgUrl}
                              alt={news.title}
                              className="max-h-80 w-full object-contain"
                              loading="lazy"
                            />
                          </div>
                        ) : null;
                      })()}
                      {news.mediaType === "youtube" ? (
                        <div className="relative mt-3 aspect-video overflow-hidden rounded-xl border border-slate-200">
                          <iframe
                            src={news.mediaSrc}
                            title={news.title}
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                            className="h-full w-full"
                          />
                        </div>
                      ) : null}
                      <p className="mb-1 mt-3 text-sm font-semibold text-slate-800">{news.author}</p>
                      <p className="mb-1 text-slate-500">{visibleSummary}</p>
                      {isLongSummary ? (
                        <button
                          type="button"
                          className="mb-2 text-sm font-medium text-blue-700 hover:text-blue-800"
                          onClick={() =>
                            setExpandedNews((prev) => ({
                              ...prev,
                              [newsKey]: !isExpanded,
                            }))
                          }
                        >
                          {isExpanded ? "Show less" : "Show more"}
                        </button>
                      ) : null}
                      <div className="flex flex-wrap gap-3 border-t border-slate-200 pt-2 text-sm text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <Eye size={14} />
                          View 1.2K
                        </span>
                        <button
                          type="button"
                          className="inline-flex items-center gap-1 bg-transparent p-0 hover:text-blue-700"
                          onClick={() => requestOpenCommentModal(news)}
                          onFocus={() => openCommentModal(news)}
                        >
                          <MessageCircle size={14} />
                          Comment 24
                        </button>
                        <span className="group relative inline-flex items-center gap-1">
                          <Share2 size={14} />
                          Share 18
                          <div className="invisible absolute left-0 top-[calc(100%+8px)] z-20 flex min-w-[140px] translate-y-1 gap-1 rounded-lg border border-slate-200 bg-white p-2 opacity-0 shadow-sm transition-all duration-200 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100">
                            <a
                              href={`https://wa.me/?text=${encodeURIComponent(`${news.title} ${shareBaseUrl}`)}`}
                              target="_blank"
                              rel="noreferrer"
                              aria-label="Share on WhatsApp"
                              className="inline-flex h-8 w-8 items-center justify-center rounded hover:bg-slate-100"
                            >
                              <svg viewBox="0 0 32 32" width="18" height="18" aria-hidden="true">
                                <path
                                  fill="#25D366"
                                  d="M16 3C8.82 3 3 8.82 3 16c0 2.54.74 5 2.12 7.12L3 29l6.07-2.01A12.9 12.9 0 0 0 16 29c7.18 0 13-5.82 13-13S23.18 3 16 3Z"
                                />
                                <path
                                  fill="#fff"
                                  d="M22.2 18.96c-.3-.15-1.78-.88-2.05-.98-.27-.1-.47-.15-.67.15-.2.3-.77.98-.95 1.18-.17.2-.35.22-.65.07-.3-.15-1.27-.47-2.42-1.5-.9-.8-1.51-1.8-1.68-2.1-.18-.3-.02-.46.13-.6.13-.13.3-.35.45-.53.15-.18.2-.3.3-.5.1-.2.05-.38-.02-.53-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.53.08-.8.38-.27.3-1.04 1.02-1.04 2.5 0 1.47 1.07 2.9 1.22 3.1.15.2 2.1 3.2 5.08 4.48.7.3 1.25.48 1.68.61.71.23 1.36.2 1.87.12.57-.08 1.78-.73 2.03-1.44.25-.7.25-1.3.18-1.43-.08-.12-.28-.2-.58-.35Z"
                                />
                              </svg>
                            </a>
                            <a
                              href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareBaseUrl)}`}
                              target="_blank"
                              rel="noreferrer"
                              aria-label="Share on Facebook"
                              className="inline-flex h-8 w-8 items-center justify-center rounded hover:bg-slate-100"
                            >
                              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                                <path
                                  fill="#1877F2"
                                  d="M24 12a12 12 0 1 0-13.88 11.86v-8.39H7.08V12h3.04V9.36c0-3 1.79-4.66 4.53-4.66 1.31 0 2.68.23 2.68.23v2.95h-1.51c-1.49 0-1.95.93-1.95 1.87V12h3.32l-.53 3.47h-2.79v8.39A12 12 0 0 0 24 12Z"
                                />
                              </svg>
                            </a>
                            <a
                              href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(news.title)}&url=${encodeURIComponent(shareBaseUrl)}`}
                              target="_blank"
                              rel="noreferrer"
                              aria-label="Share on X"
                              className="inline-flex h-8 w-8 items-center justify-center rounded hover:bg-slate-100"
                            >
                              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                                <path
                                  fill="#111827"
                                  d="M18.9 2H22l-6.77 7.74L23 22h-6.1l-4.78-6.26L6.65 22H3.54l7.24-8.27L1 2h6.26l4.32 5.71L18.9 2Zm-1.07 18h1.69L6.35 3.89H4.54L17.83 20Z"
                                />
                              </svg>
                            </a>
                            <a
                              href={`https://www.instagram.com/?url=${encodeURIComponent(shareBaseUrl)}`}
                              target="_blank"
                              rel="noreferrer"
                              aria-label="Share on Instagram"
                              className="inline-flex h-8 w-8 items-center justify-center rounded hover:bg-slate-100"
                            >
                              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                                <path
                                  fill="#E1306C"
                                  d="M7.75 2h8.5A5.75 5.75 0 0 1 22 7.75v8.5A5.75 5.75 0 0 1 16.25 22h-8.5A5.75 5.75 0 0 1 2 16.25v-8.5A5.75 5.75 0 0 1 7.75 2Zm0 1.8A3.95 3.95 0 0 0 3.8 7.75v8.5a3.95 3.95 0 0 0 3.95 3.95h8.5a3.95 3.95 0 0 0 3.95-3.95v-8.5a3.95 3.95 0 0 0-3.95-3.95h-8.5Zm8.95 1.35a1.15 1.15 0 1 1 0 2.3 1.15 1.15 0 0 1 0-2.3ZM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 1.8a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4Z"
                                />
                              </svg>
                            </a>
                          </div>
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <ThumbsUp size={14} />
                          Like 125
                        </span>
                      </div>
                          </>
                        );
                      })()}
                    </article>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Right section */}
          <div className="col-span-12 lg:col-span-3">
            <div className="grid gap-3">
              <div className="rounded-xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                <div className="p-2">
                  <div className="grid place-items-center rounded-lg bg-gradient-to-r from-slate-100 to-blue-50 py-5 text-sm font-semibold text-slate-500">
                    ADVERTISEMENT
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                <div className="p-4">
                  <small className="font-semibold text-slate-500">Download App from</small>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <div>
                      <div className="rounded-md bg-slate-900 py-2 text-center text-sm text-white">Google Play</div>
                    </div>
                    <div>
                      <div className="rounded-md bg-slate-900 py-2 text-center text-sm text-white">App Store</div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                <div className="p-4 text-sm text-slate-500">
                  <p className="mb-1">Term & Conditions · Privacy Policy</p>
                  <p className="mb-0">
                    Copyright {new Date().getFullYear()} UNNAO EXPRESS
                  </p>
                  <p className="mb-0">All rights reserved.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        aria-label="Back to top"
        className={`fixed bottom-6 right-4 z-40 rounded-full border border-slate-200 bg-white/90 p-2.5 shadow-lg backdrop-blur sm:bottom-5 sm:right-5 sm:p-3 transition ${
          showBackToTop ? "opacity-100 translate-y-0" : "pointer-events-none opacity-0 translate-y-2"
        }`}
      >
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
          <path
            fill="#003049"
            d="M12 5l-7 7 1.41 1.41L11 8.83V20h2V8.83l4.59 4.58L19 12l-7-7z"
          />
        </svg>
      </button>

      {commentModalOpen ? (
        <div
          className="fixed inset-0 z-[60] flex items-end justify-center bg-black/40 p-3 sm:items-center"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeCommentModal();
          }}
        >
          <div
            className="w-full max-w-md rounded-3xl border border-white/60 bg-gradient-to-b from-white to-slate-50 shadow-2xl max-h-[calc(100vh-2rem)] overflow-hidden flex flex-col"
            role="dialog"
            aria-modal="true"
            aria-label="Add comment"
          >
            <div className="relative border-b border-slate-200 px-4 py-4">
              <div className="absolute left-0 top-0 h-2 w-full bg-gradient-to-r from-blue-600 to-cyan-600" />
              <div>
                <div className="relative text-lg font-bold tracking-tight text-slate-900">Comment</div>
              </div>
              <button
                type="button"
                onClick={closeCommentModal}
                className="relative z-10 rounded-xl border border-slate-200 bg-white/80 p-2 text-slate-700 shadow-sm hover:bg-white"
                aria-label="Close comment modal"
              >
                ✕
              </button>
            </div>

            <form className="flex-1 overflow-y-auto p-4" onSubmit={handleCommentSubmit}>
              {commentError ? (
                <div className="mb-4 rounded-2xl border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-700">
                  {commentError}
                </div>
              ) : null}

              <div className="mb-3 grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-sm font-semibold text-slate-700">Mobile Number</label>
                  <input
                    value={commentMobile}
                    onChange={(e) => setCommentMobile(e.target.value)}
                    inputMode="numeric"
                    pattern="[0-9]*"
                    className="h-11 w-full rounded-2xl border border-slate-200 bg-white px-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                    placeholder="Mobile Number"
                    required
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-semibold text-slate-700">Name</label>
                  <input
                    value={commentName}
                    onChange={(e) => setCommentName(e.target.value)}
                    className="h-11 w-full rounded-2xl border border-slate-200 bg-white px-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                    placeholder="Name"
                    required
                  />
                </div>
              </div>

              <div className="mb-4">
                <label className="mb-1 block text-sm font-semibold text-slate-700">Comment</label>
                <textarea
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  rows={3}
                  className="w-full resize-none rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                  placeholder="अपना Comment लिखें..."
                  required
                />
              </div>

              <div className="sticky bottom-0 -mx-4 border-t border-slate-200 bg-white/90 px-4 pb-4 pt-3 backdrop-blur">
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={closeCommentModal}
                    className="h-10 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="h-10 rounded-2xl bg-gradient-to-r from-blue-600 to-cyan-600 px-4 text-sm font-semibold text-white shadow-sm hover:from-blue-700 hover:to-cyan-700"
                  >
                    Submit
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}

// Liberty Chat — Interactive Client-Side Application
(function () {
  "use strict";

  var DATA = window.LIBERTY_DATA;
  var STORAGE_KEY = DATA.STORAGE_KEY;
  var LEGACY_KEY = DATA.LEGACY_KEY;
  var TOPICS = DATA.TOPICS;
  var POST_TOPICS = DATA.POST_TOPICS;
  var COUNTIES = DATA.COUNTIES;
  var ROLES = DATA.ROLES;
  var AVATAR_COLORS = DATA.AVATAR_COLORS;
  var createSeedMembers = DATA.createSeedMembers;
  var createSeedPosts = DATA.createSeedPosts;

  function pickColor(id) {
    var str = String(id || "a");
    var sum = 0;
    for (var i = 0; i < str.length; i++) sum += str.charCodeAt(i);
    return AVATAR_COLORS[sum % AVATAR_COLORS.length];
  }

  function defaultState() {
    return {
      members: createSeedMembers(),
      currentUserId: null,
      posts: createSeedPosts(),
      helpfulPostIds: [],
      helpfulReplyIds: [],
      savedPostIds: [],
      reports: []
    };
  }

  function mergeSeedMembers(list) {
    var existing = Array.isArray(list) ? list.map(function (member) {
      var clean = Object.assign({}, member);
      delete clean.password;
      delete clean.passwordHash;
      return clean;
    }) : [];
    var seeds = createSeedMembers();
    seeds.forEach(function (seed) {
      var found = existing.find(function (m) { return m.id === seed.id; });
      if (!found) {
        existing.push(seed);
      } else {
        if (!found.bio) found.bio = seed.bio;
        if (!found.memberSince) found.memberSince = seed.memberSince;
        if (!found.avatarColor) found.avatarColor = seed.avatarColor;
      }
    });
    return existing;
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_KEY);
      if (!raw) return defaultState();
      var parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.posts)) return defaultState();
      var merged = Object.assign(defaultState(), parsed);
      var sourceMembers = Array.isArray(parsed.members) ? parsed.members : (Array.isArray(parsed.users) ? parsed.users : []);
      merged.members = mergeSeedMembers(sourceMembers);
      delete merged.users;
      return merged;
    } catch (err) {
      return defaultState();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      showToast("Storage full — photo saved for this session only.");
    }
  }

  var state = loadState();
  var ui = {
    view: "feed", // "feed" | "detail" | "saved" | "profile" | "member"
    prevView: "feed",
    selectedTopic: "All",
    sortBy: "recent",
    searchQuery: "",
    activePostId: null,
    activeMemberId: null,
    memberTab: "posts", // "posts" | "replies"
    profileTab: "posts", // "posts" | "saved"
    pendingAuthAction: null,
    pendingPhotoDataUrl: null,
    pendingPhotoLabel: "",
    pendingReplyPhotoDataUrl: null,
    pendingReplyPhotoLabel: "",
    pendingEditAvatar: undefined, // undefined = unchanged, null = remove, string = new dataUrl
    reportTarget: null
  };

  function getMemberById(id) {
    if (!id) return null;
    for (var i = 0; i < state.members.length; i++) {
      if (state.members[i].id === id) return state.members[i];
    }
    return null;
  }

  function getDisplayInfo(entity) {
    var m = getMemberById(entity.authorId);
    return {
      id: entity.authorId || "",
      name: m ? m.name : (entity.authorName || "Community Member"),
      role: m ? m.role : (entity.authorRole || "Member"),
      county: m ? m.county : (entity.county || "Liberia"),
      avatar: m ? m.avatar : null,
      color: m && m.avatarColor ? m.avatarColor : pickColor(entity.authorId || entity.authorName)
    };
  }

  function getCurrentUser() {
    if (!state.currentUserId) return null;
    return getMemberById(state.currentUserId);
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function initials(name) {
    var parts = String(name || "L").trim().split(/\s+/);
    var first = parts[0] ? parts[0][0] : "L";
    var second = parts.length > 1 && parts[parts.length - 1] ? parts[parts.length - 1][0] : "";
    return (first + second).toUpperCase();
  }

  function renderAvatarHtml(member, sizeClass) {
    var sz = sizeClass || "sm";
    var bg = (member && member.avatarColor) || pickColor(member && (member.id || member.name));
    var safeAvatar = member && safeMediaSrc(member.avatar);
    if (safeAvatar) {
      return '<span class="avatar ' + sz + '"><img src="' + escapeHtml(safeAvatar) + '" alt="' + escapeHtml(member.name || "Member") + '" /></span>';
    }
    return '<span class="avatar ' + sz + '" style="background:' + escapeHtml(bg) + ';">' + escapeHtml(initials(member ? member.name : "L")) + '</span>';
  }

  function safeMediaSrc(value) {
    if (typeof value !== "string") return null;
    var src = value.trim();
    if (/^data:image\/(?:png|jpeg|gif|webp);base64,[a-z0-9+/=\s]+$/i.test(src)) return src;
    if (/^blob:[^\s"'<>]+$/i.test(src)) return src;
    if (!/^([a-z][a-z0-9+.-]*:|\/\/)/i.test(src) && !/[\s"'<>]/.test(src)) {
      try {
        var url = new URL(src, window.location.href);
        if (url.origin === window.location.origin) return url.href;
      } catch (err) {}
    }
    return null;
  }

  function timeAgo(ts) {
    var diff = Math.max(1000, Date.now() - Number(ts || Date.now()));
    var mins = Math.floor(diff / 60000);
    if (mins < 1) return "Just now";
    if (mins < 60) return mins + "m ago";
    var hrs = Math.floor(mins / 60);
    if (hrs < 24) return hrs + "h ago";
    var days = Math.floor(hrs / 24);
    if (days < 30) return days + "d ago";
    return Math.floor(days / 30) + "mo ago";
  }

  function currentMonthYear() {
    var months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
    var d = new Date();
    return months[d.getMonth()] + " " + d.getFullYear();
  }

  var toastTimer = null;
  function showToast(msg) {
    var el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.add("show");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("show"); }, 2600);
  }

  function populateSelect(id, items, selectedVal) {
    var sel = document.getElementById(id);
    if (!sel) return;
    sel.innerHTML = items.map(function (item) {
      var s = item === selectedVal ? " selected" : "";
      return '<option value="' + escapeHtml(item) + '"' + s + '>' + escapeHtml(item) + '</option>';
    }).join("");
  }

  function openModal(id) { var el = document.getElementById(id); if (el) el.classList.add("open"); }
  function closeModal(id) { var el = document.getElementById(id); if (el) el.classList.remove("open"); }

  function compressImageFile(file, maxW, quality, callback) {
    if (!file) return;
    if (!file.type || file.type.indexOf("image/") !== 0) {
      showToast("Please select an image file.");
      return;
    }
    var reader = new FileReader();
    reader.onload = function (ev) {
      var rawDataUrl = ev.target.result;
      var img = new Image();
      img.onload = function () {
        try {
          var scale = img.width > maxW ? maxW / img.width : 1;
          var w = Math.max(1, Math.round(img.width * scale));
          var h = Math.max(1, Math.round(img.height * scale));
          var canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          var ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, w, h);
          var compressed = canvas.toDataURL("image/jpeg", quality);
          var kb = Math.max(1, Math.round((compressed.length * 3) / 4 / 1024));
          callback(compressed, "Optimized · ~" + kb + " KB");
        } catch (err) {
          callback(rawDataUrl, "Photo attached");
        }
      };
      img.onerror = function () {
        callback(rawDataUrl, "Photo attached");
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  }

  function requireAuth(callback, hint) {
    if (getCurrentUser()) { callback(); return; }
    ui.pendingAuthAction = callback;
    document.getElementById("authError").classList.remove("show");
    document.getElementById("authModalTitle").textContent = hint || "Sign in to continue";
    setAuthTab("login");
    openModal("authModal");
  }

  function setAuthTab(tab) {
    var isLogin = tab === "login";
    document.getElementById("tabLogin").classList.toggle("active", isLogin);
    document.getElementById("tabSignup").classList.toggle("active", !isLogin);
    document.getElementById("tabLogin").setAttribute("aria-selected", String(isLogin));
    document.getElementById("tabSignup").setAttribute("aria-selected", String(!isLogin));
    document.getElementById("loginForm").style.display = isLogin ? "block" : "none";
    document.getElementById("signupForm").style.display = isLogin ? "none" : "block";
    document.getElementById("authError").classList.remove("show");
  }

  function showAuthError(msg) {
    var el = document.getElementById("authError");
    el.textContent = msg;
    el.classList.add("show");
  }

  function openMemberProfile(memberId) {
    if (!memberId) return;
    var me = getCurrentUser();
    if (me && me.id === memberId) {
      ui.view = "profile";
      renderAll();
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    if (ui.view !== "member") ui.prevView = ui.view;
    ui.activeMemberId = memberId;
    ui.memberTab = "posts";
    ui.view = "member";
    renderAll();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function iconSvg(name, filled) {
    if (name === "thumb") return '<svg width="14" height="14" viewBox="0 0 24 24" fill="' + (filled ? 'currentColor' : 'none') + '" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 10v12"/><path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z"/></svg>';
    if (name === "reply") return '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>';
    if (name === "bookmark") return '<svg width="14" height="14" viewBox="0 0 24 24" fill="' + (filled ? 'currentColor' : 'none') + '" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z"/></svg>';
    if (name === "check") return '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>';
    if (name === "pin") return '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>';
    if (name === "flag") return '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" x2="4" y1="22" y2="15"/></svg>';
    if (name === "camera") return '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></svg>';
    if (name === "edit") return '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';
    return "";
  }

  function renderAuthorButton(entity, sizeClass) {
    var info = getDisplayInfo(entity);
    return (
      '<button type="button" class="author-link-btn" data-open-member="' + escapeHtml(info.id) + '" aria-label="View profile of ' + escapeHtml(info.name) + '">' +
        renderAvatarHtml({ id: info.id, name: info.name, avatar: info.avatar, avatarColor: info.color }, sizeClass || "xs") +
        '<span class="author-name">' + escapeHtml(info.name) + '</span>' +
      '</button>' +
      '<span class="role-chip">' + escapeHtml(info.role) + '</span>'
    );
  }

  function renderHeader() {
    var area = document.getElementById("headerAuthArea");
    var user = getCurrentUser();
    if (user) {
      area.innerHTML =
        '<button type="button" class="btn-header-user" id="headerProfileBtn" aria-label="Open profile">' +
          renderAvatarHtml(user, "xs") +
          '<span class="name">' + escapeHtml(user.name.split(" ")[0]) + '</span>' +
        '</button>';
      document.getElementById("headerProfileBtn").addEventListener("click", function () {
        ui.view = "profile";
        renderAll();
      });
    } else {
      area.innerHTML = '<button type="button" class="btn-header-auth" id="headerSignInBtn">Sign In</button>';
      document.getElementById("headerSignInBtn").addEventListener("click", function () {
        ui.pendingAuthAction = null;
        document.getElementById("authModalTitle").textContent = "Join Liberty Chat";
        setAuthTab("login");
        openModal("authModal");
      });
    }
  }

  function renderTopicPills() {
    var strip = document.getElementById("topicStrip");
    strip.style.display = ui.view === "feed" ? "block" : "none";
    var container = document.getElementById("topicPills");
    container.innerHTML = TOPICS.map(function (topic) {
      var active = ui.selectedTopic === topic ? " active" : "";
      return '<button type="button" class="pill' + active + '" data-topic="' + escapeHtml(topic) + '">' + escapeHtml(topic) + '</button>';
    }).join("");
    container.querySelectorAll(".pill").forEach(function (btn) {
      btn.addEventListener("click", function () {
        ui.selectedTopic = btn.getAttribute("data-topic");
        renderAll();
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    });
  }

  function renderBottomNav() {
    var map = {
      feed: document.getElementById("navFeed"),
      ask: document.getElementById("navAsk"),
      saved: document.getElementById("navSaved"),
      profile: document.getElementById("navProfile")
    };
    Object.keys(map).forEach(function (k) { map[k].classList.remove("active"); });
    if (ui.view === "feed" || ui.view === "detail" || ui.view === "member") map.feed.classList.add("active");
    else if (ui.view === "saved") map.saved.classList.add("active");
    else if (ui.view === "profile") map.profile.classList.add("active");

    document.getElementById("fabCreateBtn").classList.toggle("hidden", ui.view === "detail");
    document.getElementById("stickyReplyBar").style.display = ui.view === "detail" ? "block" : "none";
    document.getElementById("mainContainer").classList.toggle("detail-mode", ui.view === "detail");
  }

  function getFilteredPosts() {
    var q = ui.searchQuery.trim().toLowerCase();
    var list = state.posts.filter(function (p) {
      if (ui.selectedTopic !== "All" && p.topic !== ui.selectedTopic) return false;
      if (!q) return true;
      var info = getDisplayInfo(p);
      return (
        p.title.toLowerCase().indexOf(q) !== -1 ||
        p.body.toLowerCase().indexOf(q) !== -1 ||
        p.county.toLowerCase().indexOf(q) !== -1 ||
        p.topic.toLowerCase().indexOf(q) !== -1 ||
        info.name.toLowerCase().indexOf(q) !== -1
      );
    });
    list.sort(function (a, b) {
      if (ui.sortBy === "helpful") return (b.helpfulCount || 0) - (a.helpfulCount || 0);
      return (b.createdAt || 0) - (a.createdAt || 0);
    });
    return list;
  }

  function renderPostCard(post) {
    var isHelpful = state.helpfulPostIds.indexOf(post.id) !== -1;
    var isSaved = state.savedPostIds.indexOf(post.id) !== -1;
    var replyCount = Array.isArray(post.replies) ? post.replies.length : 0;
    var hasAccepted = Boolean(post.acceptedReplyId);
    var safePostPhoto = safeMediaSrc(post.photo);
    var thumbHtml = safePostPhoto ? '<img class="post-thumb" src="' + escapeHtml(safePostPhoto) + '" alt="Attached photo" />' : "";

    return (
      '<article class="post-card" data-post-id="' + escapeHtml(post.id) + '">' +
        '<div class="post-card-top">' +
          '<div class="badge-row">' +
            '<span class="topic-badge">' + escapeHtml(post.topic) + '</span>' +
            '<span class="county-tag">' + iconSvg("pin") + escapeHtml(post.county) + '</span>' +
            (hasAccepted ? '<span class="accepted-mini">' + iconSvg("check") + 'Answered</span>' : '') +
          '</div>' +
          '<span class="post-time">' + escapeHtml(timeAgo(post.createdAt)) + '</span>' +
        '</div>' +
        '<div class="post-author-row">' + renderAuthorButton(post, "xs") + '</div>' +
        '<button type="button" class="post-clickable" data-open-post="' + escapeHtml(post.id) + '">' +
          '<div class="post-content-row">' +
            '<div class="post-text-col">' +
              '<h2 class="post-title">' + escapeHtml(post.title) + '</h2>' +
              '<p class="post-preview">' + escapeHtml(post.body.replace(/\s+/g, " ").trim()) + '</p>' +
            '</div>' +
            thumbHtml +
          '</div>' +
        '</button>' +
        '<div class="post-actions">' +
          '<div class="actions-left">' +
            '<button type="button" class="action-btn' + (isHelpful ? ' helpful-active' : '') + '" data-helpful-post="' + escapeHtml(post.id) + '" aria-pressed="' + String(isHelpful) + '">' +
              iconSvg("thumb", isHelpful) + '<span>Helpful · ' + (post.helpfulCount || 0) + '</span>' +
            '</button>' +
            '<button type="button" class="action-btn" data-open-post="' + escapeHtml(post.id) + '">' +
              iconSvg("reply") + '<span>' + replyCount + '</span>' +
            '</button>' +
          '</div>' +
          '<button type="button" class="action-btn icon-only' + (isSaved ? ' save-active' : '') + '" data-save-post="' + escapeHtml(post.id) + '" aria-label="' + (isSaved ? 'Remove bookmark' : 'Save post') + '" aria-pressed="' + String(isSaved) + '">' +
            iconSvg("bookmark", isSaved) +
          '</button>' +
        '</div>' +
      '</article>'
    );
  }

  function renderFooterHtml() {
    return (
      '<footer class="proto-footer">' +
        'Prototype preview · Data &amp; photos are saved locally in your browser until wired to Supabase.' +
        '<button type="button" id="resetDemoBtn">Reset demo data</button>' +
      '</footer>'
    );
  }

  function renderFeedView(main) {
    var posts = getFilteredPosts();
    var html =
      '<div class="feed-meta-row">' +
        '<span class="feed-count">' + posts.length + (posts.length === 1 ? ' discussion' : ' discussions') + (ui.selectedTopic !== "All" ? ' in ' + escapeHtml(ui.selectedTopic) : '') + '</span>' +
        '<div class="sort-group" role="group" aria-label="Sort discussions">' +
          '<button type="button" class="sort-btn' + (ui.sortBy === "recent" ? " active" : "") + '" data-sort="recent">Recent</button>' +
          '<button type="button" class="sort-btn' + (ui.sortBy === "helpful" ? " active" : "") + '" data-sort="helpful">Helpful</button>' +
        '</div>' +
      '</div>';

    if (posts.length === 0) {
      html +=
        '<div class="empty-state">' +
          '<h3>No matching posts yet</h3>' +
          '<p>Try another topic or search term, or start the conversation.</p>' +
          '<button type="button" class="btn-primary" id="emptyAskBtn">Ask a Question</button>' +
        '</div>';
    } else {
      html += '<div class="post-list">' + posts.map(renderPostCard).join("") + '</div>';
    }
    html += renderFooterHtml();
    main.innerHTML = html;

    main.querySelectorAll("[data-sort]").forEach(function (btn) {
      btn.addEventListener("click", function () { ui.sortBy = btn.getAttribute("data-sort"); renderAll(); });
    });
    var emptyAsk = document.getElementById("emptyAskBtn");
    if (emptyAsk) emptyAsk.addEventListener("click", openCreatePostSheet);
    bindInteractiveEvents(main);
    bindFooterReset();
  }

  function renderDetailView(main) {
    var post = state.posts.find(function (p) { return p.id === ui.activePostId; });
    if (!post) { ui.view = "feed"; renderFeedView(main); return; }
    var user = getCurrentUser();
    var isHelpful = state.helpfulPostIds.indexOf(post.id) !== -1;
    var isSaved = state.savedPostIds.indexOf(post.id) !== -1;
    var isPostAuthor = user && user.id === post.authorId;
    var replies = Array.isArray(post.replies) ? post.replies : [];
    var acceptedReply = post.acceptedReplyId ? (replies.find(function (r) { return r.id === post.acceptedReplyId; }) || null) : null;

    var html =
      '<button type="button" class="detail-back" id="backToFeedBtn">' +
        '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>' +
        'Back to Feed' +
      '</button>' +
      '<article class="detail-card">' +
        '<div class="post-card-top">' +
          '<div class="badge-row">' +
            '<span class="topic-badge">' + escapeHtml(post.topic) + '</span>' +
            '<span class="county-tag">' + iconSvg("pin") + escapeHtml(post.county) + '</span>' +
          '</div>' +
          '<span class="post-time">' + escapeHtml(timeAgo(post.createdAt)) + '</span>' +
        '</div>' +
        '<div class="post-author-row">' + renderAuthorButton(post, "sm") + '</div>' +
        '<h1 class="detail-title">' + escapeHtml(post.title) + '</h1>' +
        '<div class="detail-body">' + escapeHtml(post.body) + '</div>' +
        (safeMediaSrc(post.photo) ? '<img class="detail-photo" src="' + escapeHtml(safeMediaSrc(post.photo)) + '" alt="Post attachment" />' : '') +
        '<div class="post-actions">' +
          '<div class="actions-left">' +
            '<button type="button" class="action-btn' + (isHelpful ? ' helpful-active' : '') + '" data-helpful-post="' + escapeHtml(post.id) + '">' +
              iconSvg("thumb", isHelpful) + '<span>Helpful · ' + (post.helpfulCount || 0) + '</span>' +
            '</button>' +
            '<button type="button" class="action-btn' + (isSaved ? ' save-active' : '') + '" data-save-post="' + escapeHtml(post.id) + '">' +
              iconSvg("bookmark", isSaved) + '<span>' + (isSaved ? 'Saved' : 'Save') + '</span>' +
            '</button>' +
          '</div>' +
          '<button type="button" class="action-btn" id="reportPostBtn">' + iconSvg("flag") + '<span>Report</span></button>' +
        '</div>' +
      '</article>';

    if (acceptedReply) {
      var accHelpful = state.helpfulReplyIds.indexOf(acceptedReply.id) !== -1;
      html +=
        '<section class="accepted-card" aria-label="Accepted answer">' +
          '<div class="accepted-label">' + iconSvg("check") + 'Accepted Answer</div>' +
          '<div class="reply-meta">' +
            '<div class="post-author-row" style="margin:0;">' + renderAuthorButton(acceptedReply, "xs") + '</div>' +
            '<span class="post-time">' + escapeHtml(timeAgo(acceptedReply.createdAt)) + '</span>' +
          '</div>' +
          '<p class="reply-body">' + escapeHtml(acceptedReply.body) + '</p>' +
          (safeMediaSrc(acceptedReply.photo) ? '<img class="reply-photo" src="' + escapeHtml(safeMediaSrc(acceptedReply.photo)) + '" alt="Answer attachment" />' : '') +
          '<div class="reply-actions">' +
            '<button type="button" class="action-btn' + (accHelpful ? ' helpful-active' : '') + '" data-helpful-reply="' + escapeHtml(acceptedReply.id) + '">' +
              iconSvg("thumb", accHelpful) + '<span>Helpful · ' + (acceptedReply.helpfulCount || 0) + '</span>' +
            '</button>' +
          '</div>' +
        '</section>';
    }

    html += '<div class="section-heading"><span>Replies (' + replies.length + ')</span></div>';
    if (replies.length === 0) {
      html += '<div class="empty-state" style="padding:20px 16px;"><p style="margin:0;">No replies yet. Add the first helpful perspective below.</p></div>';
    } else {
      html += '<div class="reply-list">' + replies.map(function (r) {
        var rHelpful = state.helpfulReplyIds.indexOf(r.id) !== -1;
        var isAcc = post.acceptedReplyId === r.id;
        return (
          '<div class="reply-card">' +
            '<div class="reply-meta">' +
              '<div class="post-author-row" style="margin:0;">' +
                renderAuthorButton(r, "xs") +
                (isAcc ? '<span class="accepted-mini">' + iconSvg("check") + 'Accepted</span>' : '') +
              '</div>' +
              '<span class="post-time">' + escapeHtml(timeAgo(r.createdAt)) + '</span>' +
            '</div>' +
            '<p class="reply-body">' + escapeHtml(r.body) + '</p>' +
            (safeMediaSrc(r.photo) ? '<img class="reply-photo" src="' + escapeHtml(safeMediaSrc(r.photo)) + '" alt="Reply attachment" />' : '') +
            '<div class="reply-actions">' +
              '<button type="button" class="action-btn' + (rHelpful ? ' helpful-active' : '') + '" data-helpful-reply="' + escapeHtml(r.id) + '">' +
                iconSvg("thumb", rHelpful) + '<span>Helpful · ' + (r.helpfulCount || 0) + '</span>' +
              '</button>' +
              (isPostAuthor && !isAcc ? '<button type="button" class="text-link-btn accept-btn" data-accept-reply="' + escapeHtml(r.id) + '">Mark accepted</button>' : '') +
              '<button type="button" class="text-link-btn danger-btn" data-report-reply="' + escapeHtml(r.id) + '">Report</button>' +
            '</div>' +
          '</div>'
        );
      }).join("") + '</div>';
    }

    main.innerHTML = html;
    document.getElementById("backToFeedBtn").addEventListener("click", function () {
      ui.view = "feed"; ui.activePostId = null; clearReplyPhoto(); renderAll();
    });
    document.getElementById("reportPostBtn").addEventListener("click", function () {
      openReportModal("post", post.id, null, "Report post: \"" + post.title.slice(0, 50) + "\"");
    });
    bindInteractiveEvents(main);
    main.querySelectorAll("[data-helpful-reply]").forEach(function (btn) {
      btn.addEventListener("click", function () { toggleReplyHelpful(post.id, btn.getAttribute("data-helpful-reply")); });
    });
    main.querySelectorAll("[data-accept-reply]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        post.acceptedReplyId = btn.getAttribute("data-accept-reply");
        saveState(); showToast("Marked as Accepted Answer."); renderAll();
      });
    });
    main.querySelectorAll("[data-report-reply]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        openReportModal("reply", post.id, btn.getAttribute("data-report-reply"), "Report this reply for moderator review.");
      });
    });
  }

  function computeMemberStats(memberId) {
    var posts = [];
    var replies = [];
    var helpfulReceived = 0;
    state.posts.forEach(function (p) {
      if (p.authorId === memberId) {
        posts.push(p);
        helpfulReceived += (p.helpfulCount || 0);
      }
      (p.replies || []).forEach(function (r) {
        if (r.authorId === memberId) {
          replies.push({ post: p, reply: r });
          helpfulReceived += (r.helpfulCount || 0);
        }
      });
    });
    return { posts: posts, replies: replies, helpfulReceived: helpfulReceived };
  }

  function renderMemberView(main) {
    var member = getMemberById(ui.activeMemberId);
    if (!member) { ui.view = "feed"; renderFeedView(main); return; }
    var stats = computeMemberStats(member.id);

    var html =
      '<button type="button" class="detail-back" id="backFromMemberBtn">' +
        '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>' +
        'Back' +
      '</button>' +
      '<section class="profile-card">' +
        '<div class="profile-header">' +
          renderAvatarHtml(member, "lg") +
          '<div class="profile-info">' +
            '<h1 class="profile-name">' + escapeHtml(member.name) + '</h1>' +
            '<div class="profile-tags">' +
              '<span class="role-chip">' + escapeHtml(member.role) + '</span>' +
              '<span class="county-tag">' + iconSvg("pin") + escapeHtml(member.county) + '</span>' +
            '</div>' +
            '<div class="profile-since">Member since ' + escapeHtml(member.memberSince || "2024") + '</div>' +
          '</div>' +
        '</div>' +
        (member.bio ? '<p class="profile-bio">' + escapeHtml(member.bio) + '</p>' : '') +
        '<div class="stats-grid">' +
          '<div class="stat-box"><div class="stat-val">' + stats.posts.length + '</div><div class="stat-lbl">Posts</div></div>' +
          '<div class="stat-box"><div class="stat-val">' + stats.replies.length + '</div><div class="stat-lbl">Replies</div></div>' +
          '<div class="stat-box"><div class="stat-val">' + stats.helpfulReceived + '</div><div class="stat-lbl">Helpful received</div></div>' +
        '</div>' +
      '</section>' +
      '<div class="profile-tabs">' +
        '<button type="button" class="profile-tab-btn' + (ui.memberTab === "posts" ? " active" : "") + '" data-mtab="posts">Posts (' + stats.posts.length + ')</button>' +
        '<button type="button" class="profile-tab-btn' + (ui.memberTab === "replies" ? " active" : "") + '" data-mtab="replies">Replies (' + stats.replies.length + ')</button>' +
      '</div>';

    if (ui.memberTab === "posts") {
      if (stats.posts.length === 0) {
        html += '<div class="empty-state"><p style="margin:0;">No posts from this member yet.</p></div>';
      } else {
        html += '<div class="post-list">' + stats.posts.map(renderPostCard).join("") + '</div>';
      }
    } else {
      if (stats.replies.length === 0) {
        html += '<div class="empty-state"><p style="margin:0;">No replies from this member yet.</p></div>';
      } else {
        html += '<div class="reply-list">' + stats.replies.map(function (item) {
          var isAcc = item.post.acceptedReplyId === item.reply.id;
          return (
            '<div class="reply-card reply-card-clickable" data-open-post="' + escapeHtml(item.post.id) + '">' +
              '<div class="reply-quote-post">' +
                '<span>Replied on: ' + escapeHtml(item.post.title) + '</span>' +
                (isAcc ? '<span class="accepted-mini">' + iconSvg("check") + 'Accepted</span>' : '') +
              '</div>' +
              '<p class="reply-body">' + escapeHtml(item.reply.body) + '</p>' +
              (safeMediaSrc(item.reply.photo) ? '<img class="reply-photo" src="' + escapeHtml(safeMediaSrc(item.reply.photo)) + '" alt="Reply attachment" />' : '') +
              '<div class="reply-meta" style="margin:8px 0 0;">' +
                '<span class="post-time">Helpful · ' + (item.reply.helpfulCount || 0) + '</span>' +
                '<span class="post-time">' + escapeHtml(timeAgo(item.reply.createdAt)) + '</span>' +
              '</div>' +
            '</div>'
          );
        }).join("") + '</div>';
      }
    }

    html += renderFooterHtml();
    main.innerHTML = html;

    document.getElementById("backFromMemberBtn").addEventListener("click", function () {
      if (ui.prevView === "detail" && ui.activePostId) ui.view = "detail";
      else if (ui.prevView === "saved") ui.view = "saved";
      else if (ui.prevView === "profile") ui.view = "profile";
      else ui.view = "feed";
      renderAll();
    });

    main.querySelectorAll("[data-mtab]").forEach(function (btn) {
      btn.addEventListener("click", function () { ui.memberTab = btn.getAttribute("data-mtab"); renderAll(); });
    });
    bindInteractiveEvents(main);
    bindFooterReset();
  }

  function renderSavedView(main) {
    var user = getCurrentUser();
    var savedPosts = state.posts.filter(function (p) { return state.savedPostIds.indexOf(p.id) !== -1; });
    var html = '<div class="section-heading" style="margin-top:2px;"><span>Saved Discussions (' + savedPosts.length + ')</span></div>';

    if (!user && savedPosts.length === 0) {
      html +=
        '<div class="empty-state">' +
          '<h3>Bookmark useful answers</h3>' +
          '<p>Sign in to save posts and build your personal reference list.</p>' +
          '<button type="button" class="btn-primary" id="savedSignInBtn">Sign In / Sign Up</button>' +
        '</div>';
    } else if (savedPosts.length === 0) {
      html +=
        '<div class="empty-state">' +
          '<h3>No saved posts yet</h3>' +
          '<p>Tap the bookmark icon on any post in the feed to keep it handy for later.</p>' +
          '<button type="button" class="btn-secondary" id="savedBrowseBtn">Browse Feed</button>' +
        '</div>';
    } else {
      html += '<div class="post-list">' + savedPosts.map(renderPostCard).join("") + '</div>';
    }
    html += renderFooterHtml();
    main.innerHTML = html;

    var sBtn = document.getElementById("savedSignInBtn");
    if (sBtn) sBtn.addEventListener("click", function () {
      setAuthTab("login"); document.getElementById("authModalTitle").textContent = "Sign in to save posts"; openModal("authModal");
    });
    var bBtn = document.getElementById("savedBrowseBtn");
    if (bBtn) bBtn.addEventListener("click", function () { ui.view = "feed"; renderAll(); });
    bindInteractiveEvents(main);
    bindFooterReset();
  }

  function renderProfileView(main) {
    var user = getCurrentUser();
    if (!user) {
      main.innerHTML =
        '<div class="empty-state" style="margin-top:8px;">' +
          '<h3>Your Liberty Chat Profile</h3>' +
          '<p>Sign in or create a local demo profile to ask questions, upload photos, reply, and customize your bio.</p>' +
          '<button type="button" class="btn-primary" id="profileSignInBtn">Log In / Sign Up</button>' +
        '</div>' + renderFooterHtml();
      document.getElementById("profileSignInBtn").addEventListener("click", function () {
        document.getElementById("authModalTitle").textContent = "Join Liberty Chat";
        setAuthTab("signup"); openModal("authModal");
      });
      bindFooterReset();
      return;
    }

    var stats = computeMemberStats(user.id);
    var savedPosts = state.posts.filter(function (p) { return state.savedPostIds.indexOf(p.id) !== -1; });
    var list = ui.profileTab === "saved" ? savedPosts : stats.posts;

    var html =
      '<section class="profile-card">' +
        '<div class="profile-header">' +
          '<div class="avatar-edit-wrap">' +
            renderAvatarHtml(user, "lg") +
            '<label class="avatar-cam-badge" for="quickAvatarInput" title="Change profile photo" aria-label="Change profile photo">' +
              iconSvg("camera") +
            '</label>' +
          '</div>' +
          '<div class="profile-info">' +
            '<h2 class="profile-name">' + escapeHtml(user.name) + '</h2>' +
            '<div class="profile-email">' + escapeHtml(user.email || "") + '</div>' +
            '<div class="profile-tags">' +
              '<span class="role-chip">' + escapeHtml(user.role) + '</span>' +
              '<span class="county-tag">' + iconSvg("pin") + escapeHtml(user.county) + '</span>' +
            '</div>' +
            '<div class="profile-since">Member since ' + escapeHtml(user.memberSince || "2026") + '</div>' +
          '</div>' +
        '</div>' +
        '<p class="profile-bio">' + (user.bio ? escapeHtml(user.bio) : '<span style="color:var(--ink-faint);">Add a short bio so neighbors know what you are working on.</span>') + '</p>' +
        '<div class="profile-btn-row">' +
          '<button type="button" class="btn-secondary" id="openEditProfileBtn">' + iconSvg("edit") + '<span>Edit Profile</span></button>' +
          '<button type="button" class="btn-danger-outline" id="logoutBtn">Log Out</button>' +
        '</div>' +
        '<div class="stats-grid">' +
          '<div class="stat-box"><div class="stat-val">' + stats.posts.length + '</div><div class="stat-lbl">Posts</div></div>' +
          '<div class="stat-box"><div class="stat-val">' + stats.replies.length + '</div><div class="stat-lbl">Replies</div></div>' +
          '<div class="stat-box"><div class="stat-val">' + stats.helpfulReceived + '</div><div class="stat-lbl">Helpful received</div></div>' +
        '</div>' +
      '</section>' +
      '<div class="profile-tabs">' +
        '<button type="button" class="profile-tab-btn' + (ui.profileTab === "posts" ? " active" : "") + '" data-ptab="posts">My Posts (' + stats.posts.length + ')</button>' +
        '<button type="button" class="profile-tab-btn' + (ui.profileTab === "saved" ? " active" : "") + '" data-ptab="saved">Saved (' + savedPosts.length + ')</button>' +
      '</div>';

    if (list.length === 0) {
      html +=
        '<div class="empty-state">' +
          '<h3>' + (ui.profileTab === "saved" ? "No saved posts yet" : "You haven't posted yet") + '</h3>' +
          '<p>' + (ui.profileTab === "saved" ? "Bookmark posts from the feed to find them here." : "Share a question, local lesson, or county update with the community.") + '</p>' +
          (ui.profileTab === "posts" ? '<button type="button" class="btn-primary" id="profileAskBtn">Create First Post</button>' : '') +
        '</div>';
    } else {
      html += '<div class="post-list">' + list.map(renderPostCard).join("") + '</div>';
    }

    html += renderFooterHtml();
    main.innerHTML = html;

    document.getElementById("openEditProfileBtn").addEventListener("click", openEditProfileModal);
    document.getElementById("logoutBtn").addEventListener("click", function () {
      state.currentUserId = null; saveState(); ui.view = "feed"; showToast("Signed out."); renderAll();
    });
    main.querySelectorAll("[data-ptab]").forEach(function (btn) {
      btn.addEventListener("click", function () { ui.profileTab = btn.getAttribute("data-ptab"); renderAll(); });
    });
    var pAsk = document.getElementById("profileAskBtn");
    if (pAsk) pAsk.addEventListener("click", openCreatePostSheet);
    bindInteractiveEvents(main);
    bindFooterReset();
  }

  function bindInteractiveEvents(container) {
    container.querySelectorAll("[data-open-member]").forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        openMemberProfile(btn.getAttribute("data-open-member"));
      });
    });
    container.querySelectorAll("[data-open-post]").forEach(function (el) {
      el.addEventListener("click", function () {
        ui.activePostId = el.getAttribute("data-open-post");
        ui.view = "detail";
        renderAll();
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    });
    container.querySelectorAll("[data-helpful-post]").forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        togglePostHelpful(btn.getAttribute("data-helpful-post"));
      });
    });
    container.querySelectorAll("[data-save-post]").forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        toggleSavePost(btn.getAttribute("data-save-post"));
      });
    });
  }

  function bindFooterReset() {
    var rBtn = document.getElementById("resetDemoBtn");
    if (!rBtn) return;
    rBtn.addEventListener("click", function () {
      state = defaultState();
      saveState();
      ui.selectedTopic = "All";
      ui.searchQuery = "";
      ui.view = "feed";
      ui.activePostId = null;
      ui.activeMemberId = null;
      clearPendingPhoto();
      clearReplyPhoto();
      document.getElementById("searchInput").value = "";
      showToast("Demo data restored.");
      renderAll();
    });
  }

  function togglePostHelpful(postId) {
    requireAuth(function () {
      var post = state.posts.find(function (p) { return p.id === postId; });
      if (!post) return;
      var idx = state.helpfulPostIds.indexOf(postId);
      if (idx === -1) { state.helpfulPostIds.push(postId); post.helpfulCount = (post.helpfulCount || 0) + 1; }
      else { state.helpfulPostIds.splice(idx, 1); post.helpfulCount = Math.max(0, (post.helpfulCount || 1) - 1); }
      saveState(); renderAll();
    }, "Sign in to mark posts helpful");
  }

  function toggleReplyHelpful(postId, replyId) {
    requireAuth(function () {
      var post = state.posts.find(function (p) { return p.id === postId; });
      if (!post || !Array.isArray(post.replies)) return;
      var reply = post.replies.find(function (r) { return r.id === replyId; });
      if (!reply) return;
      var idx = state.helpfulReplyIds.indexOf(replyId);
      if (idx === -1) { state.helpfulReplyIds.push(replyId); reply.helpfulCount = (reply.helpfulCount || 0) + 1; }
      else { state.helpfulReplyIds.splice(idx, 1); reply.helpfulCount = Math.max(0, (reply.helpfulCount || 1) - 1); }
      saveState(); renderAll();
    }, "Sign in to mark replies helpful");
  }

  function toggleSavePost(postId) {
    requireAuth(function () {
      var idx = state.savedPostIds.indexOf(postId);
      if (idx === -1) { state.savedPostIds.push(postId); showToast("Saved to your bookmarks."); }
      else { state.savedPostIds.splice(idx, 1); showToast("Removed from saved."); }
      saveState(); renderAll();
    }, "Sign in to save posts");
  }

  function openCreatePostSheet() {
    requireAuth(function () {
      var user = getCurrentUser();
      document.getElementById("createError").classList.remove("show");
      populateSelect("postTopic", POST_TOPICS, ui.selectedTopic !== "All" ? ui.selectedTopic : "Ask Liberia");
      populateSelect("postCounty", COUNTIES, user ? user.county : "Montserrado");
      openModal("createModal");
    }, "Sign in to create a post");
  }

  function openEditProfileModal() {
    var user = getCurrentUser();
    if (!user) return;
    ui.pendingEditAvatar = undefined;
    document.getElementById("editName").value = user.name || "";
    document.getElementById("editBio").value = user.bio || "";
    populateSelect("editCounty", COUNTIES, user.county || "Montserrado");
    populateSelect("editRole", ROLES, user.role || "Builder");
    updateEditAvatarPreview(user);
    openModal("editProfileModal");
  }

  function updateEditAvatarPreview(user) {
    var avatarData = ui.pendingEditAvatar !== undefined ? ui.pendingEditAvatar : user.avatar;
    var previewUser = { id: user.id, name: user.name, avatar: avatarData, avatarColor: user.avatarColor };
    document.getElementById("editAvatarPreview").innerHTML = renderAvatarHtml(previewUser, "lg");
    document.getElementById("removeEditAvatarBtn").style.display = avatarData ? "inline-flex" : "none";
  }

  function openReportModal(type, postId, replyId, label) {
    requireAuth(function () {
      ui.reportTarget = { type: type, postId: postId, replyId: replyId || null };
      document.getElementById("reportContextLabel").textContent = label;
      document.getElementById("reportNote").value = "";
      openModal("reportModal");
    }, "Sign in to report content");
  }

  function clearPendingPhoto() {
    ui.pendingPhotoDataUrl = null;
    ui.pendingPhotoLabel = "";
    document.getElementById("photoFileInput").value = "";
    document.getElementById("photoCameraInput").value = "";
    document.getElementById("photoPreviewWrap").classList.remove("show");
    document.getElementById("photoPreviewImg").removeAttribute("src");
  }

  function clearReplyPhoto() {
    ui.pendingReplyPhotoDataUrl = null;
    ui.pendingReplyPhotoLabel = "";
    document.getElementById("replyPhotoInput").value = "";
    document.getElementById("replyPhotoPreview").classList.remove("show");
    document.getElementById("replyPhotoPreviewImg").removeAttribute("src");
  }

  function renderAll() {
    renderHeader();
    renderTopicPills();
    renderBottomNav();
    var main = document.getElementById("mainContainer");
    if (ui.view === "detail") renderDetailView(main);
    else if (ui.view === "member") renderMemberView(main);
    else if (ui.view === "saved") renderSavedView(main);
    else if (ui.view === "profile") renderProfileView(main);
    else renderFeedView(main);
  }

  // Wire controls
  populateSelect("signupCounty", COUNTIES, "Montserrado");
  populateSelect("signupRole", ROLES, "Founder");
  populateSelect("postTopic", POST_TOPICS, "Ask Liberia");
  populateSelect("postCounty", COUNTIES, "Montserrado");
  populateSelect("editCounty", COUNTIES, "Montserrado");
  populateSelect("editRole", ROLES, "Builder");

  document.getElementById("brandHomeBtn").addEventListener("click", function () {
    ui.view = "feed"; ui.selectedTopic = "All"; ui.activePostId = null; clearReplyPhoto(); renderAll();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  document.getElementById("toggleSearchBtn").addEventListener("click", function () {
    var drawer = document.getElementById("searchDrawer");
    drawer.classList.toggle("open");
    if (drawer.classList.contains("open")) document.getElementById("searchInput").focus();
  });

  document.getElementById("searchInput").addEventListener("input", function (e) {
    ui.searchQuery = e.target.value;
    if (ui.view !== "feed") ui.view = "feed";
    renderAll();
  });

  document.getElementById("searchClearBtn").addEventListener("click", function () {
    ui.searchQuery = "";
    document.getElementById("searchInput").value = "";
    document.getElementById("searchDrawer").classList.remove("open");
    renderAll();
  });

  document.getElementById("fabCreateBtn").addEventListener("click", openCreatePostSheet);
  document.getElementById("navFeed").addEventListener("click", function () {
    ui.view = "feed"; ui.activePostId = null; clearReplyPhoto(); renderAll(); window.scrollTo({ top: 0, behavior: "smooth" });
  });
  document.getElementById("navAsk").addEventListener("click", openCreatePostSheet);
  document.getElementById("navSaved").addEventListener("click", function () {
    ui.view = "saved"; ui.activePostId = null; clearReplyPhoto(); renderAll(); window.scrollTo({ top: 0, behavior: "smooth" });
  });
  document.getElementById("navProfile").addEventListener("click", function () {
    ui.view = "profile"; ui.activePostId = null; clearReplyPhoto(); renderAll(); window.scrollTo({ top: 0, behavior: "smooth" });
  });

  document.querySelectorAll("[data-close]").forEach(function (btn) {
    btn.addEventListener("click", function () { closeModal(btn.getAttribute("data-close")); });
  });
  document.querySelectorAll(".modal-backdrop").forEach(function (bd) {
    bd.addEventListener("click", function (e) { if (e.target === bd) bd.classList.remove("open"); });
  });

  document.getElementById("tabLogin").addEventListener("click", function () { setAuthTab("login"); });
  document.getElementById("tabSignup").addEventListener("click", function () { setAuthTab("signup"); });

  document.getElementById("demoQuickLoginBtn").addEventListener("click", function () {
    state.currentUserId = "demo-member";
    saveState(); closeModal("authModal");
    showToast("Opened Musa Kollie's local demo profile.");
    var pending = ui.pendingAuthAction; ui.pendingAuthAction = null;
    renderAll(); if (pending) pending();
  });

  document.getElementById("loginForm").addEventListener("submit", function (e) {
    e.preventDefault();
    state.currentUserId = "demo-member";
    saveState(); closeModal("authModal"); document.getElementById("loginForm").reset();
    showToast("Opened local demo profile.");
    var pending = ui.pendingAuthAction; ui.pendingAuthAction = null;
    renderAll(); if (pending) pending();
  });

  document.getElementById("signupForm").addEventListener("submit", function (e) {
    e.preventDefault();
    showAuthError("New account creation is disabled in this static demo.");
  });

  // Post Photo Upload & Camera
  function onPostPhotoPicked(e) {
    var file = e.target.files && e.target.files[0];
    if (!file) return;
    compressImageFile(file, 960, 0.78, function (dataUrl, label) {
      ui.pendingPhotoDataUrl = dataUrl;
      ui.pendingPhotoLabel = label;
      document.getElementById("photoPreviewImg").src = dataUrl;
      document.getElementById("photoSizeNote").textContent = label;
      document.getElementById("photoPreviewWrap").classList.add("show");
    });
  }
  document.getElementById("photoFileInput").addEventListener("change", onPostPhotoPicked);
  document.getElementById("photoCameraInput").addEventListener("change", onPostPhotoPicked);
  document.getElementById("removePhotoBtn").addEventListener("click", clearPendingPhoto);

  // Quick Avatar Upload in Profile Tab
  document.getElementById("quickAvatarInput").addEventListener("change", function (e) {
    var file = e.target.files && e.target.files[0];
    var user = getCurrentUser();
    if (!file || !user) return;
    compressImageFile(file, 280, 0.82, function (dataUrl) {
      user.avatar = dataUrl;
      saveState();
      showToast("Profile photo updated.");
      renderAll();
    });
    e.target.value = "";
  });

  // Edit Profile Avatar Controls
  document.getElementById("editAvatarInput").addEventListener("change", function (e) {
    var file = e.target.files && e.target.files[0];
    var user = getCurrentUser();
    if (!file || !user) return;
    compressImageFile(file, 280, 0.82, function (dataUrl) {
      ui.pendingEditAvatar = dataUrl;
      updateEditAvatarPreview(user);
    });
    e.target.value = "";
  });
  document.getElementById("removeEditAvatarBtn").addEventListener("click", function () {
    var user = getCurrentUser();
    if (!user) return;
    ui.pendingEditAvatar = null;
    updateEditAvatarPreview(user);
  });

  document.getElementById("editProfileForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var user = getCurrentUser();
    if (!user) return;
    var newName = document.getElementById("editName").value.trim();
    if (!newName) return;
    user.name = newName;
    user.county = document.getElementById("editCounty").value;
    user.role = document.getElementById("editRole").value;
    user.bio = document.getElementById("editBio").value.trim();
    if (ui.pendingEditAvatar !== undefined) user.avatar = ui.pendingEditAvatar;
    saveState();
    closeModal("editProfileModal");
    showToast("Profile updated.");
    renderAll();
  });

  // Reply Photo Upload
  document.getElementById("replyPhotoInput").addEventListener("change", function (e) {
    var file = e.target.files && e.target.files[0];
    if (!file) return;
    compressImageFile(file, 800, 0.78, function (dataUrl, label) {
      ui.pendingReplyPhotoDataUrl = dataUrl;
      ui.pendingReplyPhotoLabel = label;
      document.getElementById("replyPhotoPreviewImg").src = dataUrl;
      document.getElementById("replyPhotoNote").textContent = label;
      document.getElementById("replyPhotoPreview").classList.add("show");
    });
  });
  document.getElementById("removeReplyPhotoBtn").addEventListener("click", clearReplyPhoto);

  // Create Post Submit
  document.getElementById("createPostForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var user = getCurrentUser();
    if (!user) { closeModal("createModal"); openCreatePostSheet(); return; }
    var title = document.getElementById("postTitle").value.trim();
    var body = document.getElementById("postBody").value.trim();
    if (!title || !body) {
      var errEl = document.getElementById("createError");
      errEl.textContent = "Please add both a title and details for your post.";
      errEl.classList.add("show"); return;
    }
    state.posts.unshift({
      id: "post-" + Date.now(),
      topic: document.getElementById("postTopic").value,
      county: document.getElementById("postCounty").value,
      authorId: user.id,
      authorName: user.name,
      authorRole: user.role,
      title: title,
      body: body,
      photo: ui.pendingPhotoDataUrl || null,
      createdAt: Date.now(),
      helpfulCount: 0,
      acceptedReplyId: null,
      replies: []
    });
    saveState();
    document.getElementById("createPostForm").reset();
    clearPendingPhoto();
    closeModal("createModal");
    ui.selectedTopic = "All";
    ui.searchQuery = "";
    document.getElementById("searchInput").value = "";
    ui.view = "feed";
    showToast("Posted to the feed.");
    renderAll();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  // Reply Submit
  document.getElementById("replyForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var input = document.getElementById("replyInput");
    var text = input.value.trim();
    if (!text && !ui.pendingReplyPhotoDataUrl) return;
    requireAuth(function () {
      var user = getCurrentUser();
      var post = state.posts.find(function (p) { return p.id === ui.activePostId; });
      if (!post) return;
      if (!Array.isArray(post.replies)) post.replies = [];
      post.replies.push({
        id: "rep-" + Date.now(),
        authorId: user.id,
        authorName: user.name,
        authorRole: user.role,
        body: text,
        photo: ui.pendingReplyPhotoDataUrl || null,
        createdAt: Date.now(),
        helpfulCount: 0
      });
      input.value = "";
      clearReplyPhoto();
      saveState();
      showToast("Reply posted.");
      renderAll();
    }, "Sign in to post a reply");
  });

  // Report Submit
  document.getElementById("reportForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var selected = document.querySelector('input[name="reportReason"]:checked');
    state.reports.push({
      id: "rpt-" + Date.now(),
      target: ui.reportTarget,
      reason: selected ? selected.value : "Other",
      note: document.getElementById("reportNote").value.trim(),
      createdAt: Date.now()
    });
    saveState(); closeModal("reportModal"); showToast("Report submitted for review.");
  });

  renderAll();
})();

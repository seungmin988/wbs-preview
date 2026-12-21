(() => {
  const KEY = "wbs-preview.v1";
  const DAY = 86400000;
  const $app = document.getElementById("app");
  const S = {
    projects: [],
    pid: null,
    scale: localStorage.getItem("wbs.sc") || "day",
    filter: { grp: 0, who: "", st: "", q: "" },
    collapsed: new Set(),
    sel: null,
    mview: localStorage.getItem("wbs.mv") === "gantt" ? "gantt" : "grid",
    gw: 640,
  };

  const TREE = [
    ["착수", [
      { key: "kick", name: "착수 보고회", out: "착수보고서", who: ["김○수"], s: 0, d: 1 },
      { key: "plan", name: "수행계획서 작성·승인", out: "수행계획서", who: ["김○수", "이○진"], s: 1, d: 3, after: "kick" },
      { key: "itv", name: "이해관계자 면담", out: "면담록", who: ["이○진"], s: 2, d: 3, after: "kick" },
    ]],
    ["현황 분석", [
      ["현행 업무 조사", [
        { key: "as1", name: "전자결재 흐름 조사", out: "업무흐름도", who: ["박○영"], s: 5, d: 3, after: "plan" },
        { key: "as2", name: "메일·주소록 사용 현황", out: "현황표", who: ["최○호"], s: 5, d: 3, after: "plan" },
        { key: "as3", name: "게시판·자료실 현황", out: "현황표", who: ["정○민"], s: 6, d: 3, after: "plan" },
      ]],
      { key: "iflist", name: "인터페이스 목록 정리", out: "IF 목록", who: ["최○호"], s: 8, d: 4, after: "as2" },
      { key: "datacnt", name: "데이터 현황 조사(건수·용량)", out: "데이터 현황서", who: ["정○민"], s: 9, d: 4, late: true, note: "운영 DB 조회 승인 대기 — 첨부 용량만 남음" },
      { key: "asrep", name: "현황 분석 보고", out: "분석보고서", who: ["이○진"], s: 13, d: 2, after: "iflist" },
    ]],
    ["설계", [
      ["화면 설계", [
        { key: "ui1", name: "결재함·기안 화면", out: "화면설계서", who: ["박○영"], s: 15, d: 4, after: "asrep" },
        { key: "ui2", name: "메일 화면", out: "화면설계서", who: ["강○우"], s: 15, d: 4, after: "asrep" },
        { key: "ui3", name: "게시판 화면", out: "화면설계서", who: ["정○민"], s: 17, d: 3, after: "asrep" },
        { key: "ui4", name: "모바일 화면", out: "화면설계서", who: ["강○우"], s: 19, d: 4, after: "ui2", slip: 2, note: "결재 서명 화면 추가 요청으로 2일 늦게 끝남" },
      ]],
      ["데이터 이관 설계", [
        { key: "mg1", name: "이관 대상·범위 확정", out: "이관범위서", who: ["윤○아"], s: 15, d: 3, after: "datacnt" },
        { key: "mg2", name: "매핑 정의서 작성", out: "매핑정의서", who: ["윤○아"], s: 18, d: 5, after: "mg1" },
        { key: "mg3", name: "이관 검증 기준", out: "검증기준서", who: ["윤○아", "이○진"], s: 22, d: 3, after: "mg2" },
      ]],
      { key: "ifd", name: "인터페이스 설계", out: "IF 정의서", who: ["최○호"], s: 19, d: 5, after: "iflist" },
      { key: "dsr", name: "설계 검토 회의", out: "회의록", who: ["김○수"], s: 25, d: 1, after: "mg3" },
    ]],
    ["개발", [
      ["전자결재", [
        { key: "dv1", name: "결재 양식 변환(120종)", out: "양식", who: ["박○영"], s: 24, d: 8, after: "ui1", note: "120종 중 71종 변환" },
        { key: "dv2", name: "결재선·위임 규칙 이관", out: "소스", who: ["박○영"], s: 32, d: 4, after: "dv1" },
        { key: "dv3", name: "결재 문서 이관 배치", out: "소스", who: ["윤○아"], s: 26, d: 6, after: "mg2" },
      ]],
      ["메일", [
        { key: "ml1", name: "메일함 이관 도구", out: "소스", who: ["강○우"], s: 24, d: 6, after: "ui2" },
        { key: "ml2", name: "주소록·그룹 이관", out: "소스", who: ["강○우"], s: 24, d: 3, after: "ui2", late: true, note: "공용 그룹 소유자 확인 중" },
        { key: "ml3", name: "스팸·보안 정책 이전", out: "설정서", who: ["최○호"], s: 31, d: 3, after: "ml1" },
      ]],
      ["게시판", [
        { key: "bd1", name: "게시판 구조 생성", out: "소스", who: ["정○민"], s: 24, d: 3, after: "ui3" },
        { key: "bd2", name: "게시글·첨부 이관 배치", out: "소스", who: ["정○민"], s: 27, d: 6, after: "bd1" },
      ]],
      ["인터페이스", [
        { key: "if1", name: "인사 조직도 동기화", out: "소스", who: ["최○호"], s: 26, d: 5, after: "ifd" },
        { key: "if2", name: "ERP 결재 연동", out: "소스", who: ["최○호"], s: 31, d: 6, after: "if1" },
        { key: "if3", name: "SSO 로그인 연동", out: "소스", who: ["강○우"], s: 33, d: 4, after: "ifd" },
      ]],
    ]],
    ["시험", [
      { key: "ut", name: "단위 시험", out: "단위시험결과서", who: ["박○영", "강○우", "정○민"], s: 37, d: 4, after: "if3" },
      ["통합 시험", [
        { key: "it0", name: "시험 시나리오 작성", out: "시나리오", who: ["이○진"], s: 20, d: 4, after: "asrep" },
        { key: "it1", name: "1차 통합 시험", out: "통합시험결과서", who: ["이○진"], s: 41, d: 4, after: "ut" },
        { key: "it2", name: "결함 조치", out: "조치내역", who: ["박○영", "강○우"], s: 45, d: 3, after: "it1" },
        { key: "it3", name: "2차 통합 시험", out: "통합시험결과서", who: ["이○진"], s: 48, d: 2, after: "it2" },
      ]],
      { key: "pt", name: "성능 시험", out: "성능시험결과", who: ["최○호"], s: 45, d: 3, after: "it1" },
      { key: "uat", name: "사용자 인수 시험", out: "인수확인서", who: ["김○수"], s: 50, d: 3, after: "it3" },
    ]],
    ["이관·오픈", [
      { key: "rh1", name: "이관 리허설 1차", out: "리허설결과", who: ["윤○아"], s: 50, d: 2, after: "dv3" },
      { key: "rh2", name: "이관 리허설 2차", out: "리허설결과", who: ["윤○아"], s: 53, d: 2, after: "rh1" },
      { key: "edu", name: "사용자 교육", out: "교육자료", who: ["정○민"], s: 52, d: 3 },
      { key: "cut", name: "본 이관", out: "이관결과서", who: ["윤○아", "최○호"], s: 56, d: 2, after: "rh2" },
      { key: "open", name: "오픈", out: "오픈보고", who: ["김○수"], s: 58, d: 1, after: "cut" },
    ]],
    ["안정화", [
      { key: "hd", name: "집중 지원(헬프데스크)", out: "지원일지", who: ["강○우", "정○민"], s: 59, d: 10, after: "open" },
      { key: "fin", name: "완료 보고", out: "완료보고서", who: ["김○수"], s: 69, d: 1, after: "hd" },
    ]],
  ];

  const iso = (d) => {
    const x = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
    return x.toISOString().slice(0, 10);
  };
  const todayIso = () => iso(new Date());
  const parseDay = (s) => (s ? new Date(s + "T00:00:00") : null);
  const uid = () => Math.random().toString(36).slice(2, 10);
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);

  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else if (k === "class") el.className = v;
      else if (k === "style") el.style.cssText = v;
      else el.setAttribute(k, v === true ? "" : v);
    }
    for (const c of kids.flat()) {
      if (c == null || c === false) continue;
      el.append(c instanceof Node ? c : String(c));
    }
    return el;
  }
  const btn = (label, onclick, cls = "") => h("button", { class: `ax-btn ${cls}`, onclick }, label);
  function currentTheme() {
    return localStorage.getItem("wbs.theme") === "light" ? "light" : "dark";
  }
  function applyTheme(next) {
    const theme = next === "light" ? "light" : "dark";
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("wbs.theme", theme);
  }
  function themeBtn() {
    const dark = currentTheme() !== "light";
    return btn(dark ? "라이트" : "다크", () => {
      applyTheme(dark ? "light" : "dark");
      if (S.pid) renderProject();
      else renderList();
    });
  }
  function toast(msg) {
    const t = h("div", { class: "toast" }, msg);
    document.body.append(t);
    setTimeout(() => t.remove(), 2400);
  }

  function save() {
    localStorage.setItem(KEY, JSON.stringify({ projects: S.projects }));
  }
  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || "null");
      S.projects = raw && Array.isArray(raw.projects) ? raw.projects : [];
    } catch (_) {
      S.projects = [];
    }
  }

  function workdays(today) {
    const TODAY_AT = 28;
    const work = (d) => d.getDay() !== 0 && d.getDay() !== 6;
    const back = [];
    let d = new Date(today);
    while (back.length < TODAY_AT) {
      d = new Date(d.getTime() - DAY);
      if (work(d)) back.push(new Date(d));
    }
    const days = back.reverse();
    d = new Date(today);
    while (days.length < 90) {
      if (work(d)) days.push(new Date(d));
      d = new Date(d.getTime() + DAY);
    }
    return days;
  }

  function sampleProject() {
    const days = workdays(new Date());
    const t = 28;
    const items = [];
    const wbsOf = {};
    const pending = [];
    let seq = 1;
    const walk = (nodes, parentId, prefix, level) => {
      nodes.forEach((node, i) => {
        const num = prefix + (i + 1);
        const id = "s" + seq++;
        if (Array.isArray(node)) {
          items.push({
            id, parentId, wbs: num, level, name: node[0], deliverable: "", assignees: "",
            predecessor: "", planStart: "", planEnd: "", actStart: "", actEnd: "", status: "예정", note: "",
          });
          walk(node[1], id, num + ".", level + 1);
          return;
        }
        const s = node.s, e = node.s + node.d - 1;
        const row = {
          id, parentId, wbs: num, level, name: node.name, deliverable: node.out,
          assignees: node.who.join(", "), predecessor: "", planStart: iso(days[s]), planEnd: iso(days[e]),
          actStart: "", actEnd: "", status: "예정", note: node.note || "",
        };
        if (s > t) row.status = "예정";
        else if (e < t && !node.late) {
          row.status = "완료";
          row.actStart = iso(days[s]);
          row.actEnd = iso(days[Math.min(e + (node.slip || 0), t - 1)]);
        } else {
          row.status = "진행";
          row.actStart = iso(days[s]);
        }
        wbsOf[node.key] = num;
        if (node.after) pending.push([row, node.after]);
        items.push(row);
      });
    };
    walk(TREE, null, "", 0);
    for (const [row, key] of pending) row.predecessor = wbsOf[key] || "";
    const p = {
      id: uid(),
      name: "[예시] 그룹웨어 전환 (합성 자료)",
      sample: true,
      items,
    };
    rollup(p);
    return p;
  }

  function childrenOf(p, id) {
    return p.items.filter((x) => x.parentId === id);
  }
  function hasChildren(p, id) {
    return p.items.some((x) => x.parentId === id);
  }
  function leavesOf(p, id) {
    const kids = childrenOf(p, id);
    if (!kids.length) return p.items.filter((x) => x.id === id);
    return kids.flatMap((k) => leavesOf(p, k.id));
  }
  function isLate(it) {
    return !!(it.planEnd && it.planEnd < todayIso() && it.status !== "완료");
  }
  function rollup(p) {
    const byParent = new Map();
    for (const it of p.items) {
      if (!byParent.has(it.parentId)) byParent.set(it.parentId, []);
      byParent.get(it.parentId).push(it);
    }
    const walk = (id) => {
      const kids = byParent.get(id) || [];
      kids.forEach((k) => walk(k.id));
      if (!id) return;
      const me = p.items.find((x) => x.id === id);
      if (!me || !kids.length) return;
      const starts = kids.map((k) => k.planStart).filter(Boolean).sort();
      const ends = kids.map((k) => k.planEnd).filter(Boolean).sort();
      me.planStart = starts[0] || "";
      me.planEnd = ends[ends.length - 1] || "";
      const leaves = leavesOf(p, id);
      const done = leaves.filter((x) => x.status === "완료").length;
      me.status = done === leaves.length ? "완료" : leaves.every((x) => x.status === "예정") ? "예정" : "진행";
      const actS = kids.map((k) => k.actStart).filter(Boolean).sort();
      me.actStart = actS[0] || "";
      me.actEnd = me.status === "완료" ? (kids.map((k) => k.actEnd).filter(Boolean).sort().pop() || "") : "";
    };
    walk(null);
    renumber(p);
  }
  function renumber(p) {
    const walk = (parentId, prefix, level) => {
      childrenOf(p, parentId).forEach((it, i) => {
        it.wbs = prefix + (i + 1);
        it.level = level;
        walk(it.id, it.wbs + ".", level + 1);
      });
    };
    walk(null, "", 0);
  }
  function ordered(p) {
    const out = [];
    const walk = (parentId) => {
      for (const it of childrenOf(p, parentId)) {
        out.push(it);
        if (!S.collapsed.has(it.id)) walk(it.id);
      }
    };
    walk(null);
    return out;
  }
  function projectStats(p) {
    const leaves = p.items.filter((it) => !hasChildren(p, it.id));
    const done = leaves.filter((it) => it.status === "완료").length;
    const late = leaves.filter(isLate).length;
    const run = leaves.filter((it) => it.status === "진행").length;
    const starts = p.items.map((x) => x.planStart).filter(Boolean).sort();
    const ends = p.items.map((x) => x.planEnd).filter(Boolean).sort();
    return { leaves: leaves.length, done, late, run, start: starts[0] || "", end: ends[ends.length - 1] || "" };
  }
  function current() {
    return S.projects.find((p) => p.id === S.pid) || null;
  }

  function ensureSample() {
    if (!S.projects.some((p) => p.sample)) {
      S.projects.unshift(sampleProject());
      save();
    }
  }

  function route() {
    const m = location.hash.match(/^#\/p\/([^/]+)/);
    if (m) {
      S.pid = m[1];
      if (!current()) {
        location.hash = "";
        return;
      }
      renderProject();
    } else {
      S.pid = null;
      S.sel = null;
      renderList();
    }
  }

  function renderList() {
    document.body.classList.remove("board-on");
    const cards = S.projects.map((p) => {
      const st = projectStats(p);
      return h("div", { class: "pcard", onclick: () => { location.hash = "#/p/" + p.id; } },
        h("div", null, h("div", { class: "nm" }, p.sample ? h("span", { class: "chip" }, "예시") : null, p.sample ? " " : null, p.name),
          h("small", null, "이 브라우저에만 저장")),
        h("div", { class: "muted" }, st.start ? `${st.start.replaceAll("-", ".")} ~ ${st.end.slice(5).replace("-", "/")}` : "일정 없음"),
        h("div", { class: "pg" }, h("div", { class: "meter" }, h("i", { style: `width:${pct(st.done, st.leaves)}%` })),
          h("small", null, `${pct(st.done, st.leaves)}% · ${st.done}/${st.leaves}`)),
        st.late ? h("span", { class: "st late" }, `지연 ${st.late}`) : h("span", { class: "muted" }, "지연 없음"));
    });
    const hello = h("div", { class: "hello" }, h("b", null, "프로젝트가 없습니다"),
      "예시 프로젝트를 열거나, WBS 엑셀을 올려 표와 간트를 볼 수 있습니다.",
      h("div", { class: "row" }, btn("예시 프로젝트", openSample), btn("엑셀로 만들기", () => importDialog()), btn("+ 새 프로젝트", newProject, "ax-btn--primary")));
    $app.replaceChildren(
      h("div", { class: "top" }, h("h1", null, "일정·WBS"), h("span", { class: "sp" }),
        btn("예시 프로젝트", openSample, "ax-btn--ghost"),
        btn("엑셀로 만들기", () => importDialog()),
        themeBtn(),
        btn("+ 새 프로젝트", newProject, "ax-btn--primary")),
      h("div", { class: "list" }, cards.length
        ? [h("div", { class: "lhead" }, h("span", null, "프로젝트"), h("span", null, "기간"), h("span", null, "진척(완료 / 말단 항목)"), h("span", null, "지연")), ...cards]
        : hello));
  }

  function openSample() {
    let p = S.projects.find((x) => x.sample);
    if (!p) {
      p = sampleProject();
      S.projects.unshift(p);
      save();
    }
    location.hash = "#/p/" + p.id;
  }
  function newProject() {
    const name = prompt("프로젝트 이름");
    if (!name || !name.trim()) return;
    const p = { id: uid(), name: name.trim(), sample: false, items: [] };
    S.projects.unshift(p);
    save();
    location.hash = "#/p/" + p.id;
  }

  function visible(p) {
    const f = S.filter;
    const rows = ordered(p);
    if (!f.grp && !f.who && !f.st && !f.q.trim()) return rows;
    const q = f.q.trim().toLowerCase();
    const hit = (it) => {
      if (f.grp && rootId(p, it) !== f.grp) return false;
      if (f.who && !it.assignees.split(",").map((x) => x.trim()).includes(f.who)) return false;
      if (f.st === "late" && !isLate(it)) return false;
      if (f.st && f.st !== "late" && it.status !== f.st) return false;
      if (q && !(`${it.name} ${it.deliverable} ${it.note}`.toLowerCase().includes(q))) return false;
      return true;
    };
    const keep = new Set();
    for (const it of p.items) {
      if (!hit(it)) continue;
      let cur = it;
      while (cur) {
        keep.add(cur.id);
        cur = p.items.find((x) => x.id === cur.parentId);
      }
    }
    return rows.filter((it) => keep.has(it.id));
  }
  function rootId(p, it) {
    let cur = it;
    while (cur.parentId) cur = p.items.find((x) => x.id === cur.parentId) || cur;
    return cur.id;
  }

  function range(p) {
    const ds = p.items.flatMap((i) => [i.planStart, i.planEnd, i.actStart, i.actEnd]).filter(Boolean).sort();
    let a = parseDay(ds[0] || todayIso());
    let b = parseDay(ds[ds.length - 1] || todayIso());
    const t = parseDay(todayIso());
    if (t < a) a = t;
    if (t > b) b = t;
    a = new Date(a.getTime() - 7 * DAY);
    b = new Date(b.getTime() + 14 * DAY);
    while (a.getDay() !== 1) a = new Date(a.getTime() - DAY);
    return [a, Math.round((b - a) / DAY) + 1];
  }

  function renderProject() {
    const p = current();
    if (!p) return;
    rollup(p);
    document.body.classList.add("board-on");
    const st = projectStats(p);
    const tops = childrenOf(p, null);
    const whoSet = [...new Set(p.items.flatMap((it) => it.assignees.split(",").map((x) => x.trim()).filter(Boolean)))].sort();
    const F = S.filter;
    const pill = (label, sel) => h("label", { class: "pill" }, h("span", { class: "k" }, label), sel);
    const sel = (onchange, opts) => h("select", { onchange }, ...opts.map(([v, t, on]) => h("option", { value: v, selected: !!on }, t)));
    const search = h("input", { class: "search", type: "search", placeholder: "업무명·산출물 찾기", value: F.q,
      oninput: (e) => { F.q = e.target.value; renderProject(); } });

    const top = h("div", { class: "top" },
      h("div", null, h("div", { class: "crumb", onclick: () => { location.hash = ""; } }, "일정·WBS"),
        h("h1", null, p.name, p.sample ? h("span", { class: "chip" }, "예시") : null)),
      h("span", { class: "sp" }),
      h("div", { class: "kpi" },
        h("div", { class: "meter" }, h("i", { style: `width:${pct(st.done, st.leaves)}%` })),
        h("span", null, "진척률 ", h("b", { class: "acc" }, pct(st.done, st.leaves) + "%")),
        h("span", null, "완료 ", h("b", null, `${st.done}/${st.leaves}`)),
        h("span", null, "진행 ", h("b", { class: "acc" }, String(st.run))),
        st.late ? h("span", { class: "bad" }, "지연 ", h("b", null, String(st.late))) : null),
      btn("+ 항목", () => addItem(null), "ax-btn--primary"),
      btn("엑셀 가져오기", () => importDialog(p.id)),
      themeBtn(),
      btn("목록", () => { location.hash = ""; }));

    const bar = h("div", { class: "bar" },
      h("span", { class: "seg mob" }, ...[["grid", "표"], ["gantt", "간트"]].map(([v, t]) =>
        btn(t, () => { S.mview = v; localStorage.setItem("wbs.mv", v); renderProject(); }, S.mview === v ? "on" : ""))),
      pill("업무", sel((e) => { F.grp = e.target.value; renderProject(); },
        [["", "전체", !F.grp], ...tops.map((t) => [t.id, `${t.wbs}. ${t.name}`, F.grp === t.id])])),
      pill("담당", sel((e) => { F.who = e.target.value; renderProject(); },
        [["", "전체", !F.who], ...whoSet.map((w) => [w, w, F.who === w])])),
      pill("상태", sel((e) => { F.st = e.target.value; renderProject(); },
        [["", "전체", !F.st], ["예정", "예정", F.st === "예정"], ["진행", "진행", F.st === "진행"], ["완료", "완료", F.st === "완료"], ["late", "지연", F.st === "late"]])),
      h("span", { class: "seg" }, ...[["1", "1"], ["2", "2"], ["3", "3"], ["", "전체"]].map(([v, t]) =>
        btn(t, () => setLevel(p, v), "ax-btn"))),
      h("span", { class: "scale" }, ...[["day", "일"], ["week", "주"]].map(([v, t]) =>
        btn(t, () => { S.scale = v; localStorage.setItem("wbs.sc", v); renderProject(); }, S.scale === v ? "on" : ""))),
      btn("오늘", scrollToday),
      h("span", { class: "sp" }), search);

    const rows = visible(p);
    const [d0, nd] = range(p);
    const dw = S.scale === "week" ? 16 : 28;
    document.documentElement.style.setProperty("--dw", dw + "px");
    document.documentElement.style.setProperty("--gw", S.gw + "px");
    const x = (s) => Math.round((parseDay(s) - d0) / DAY) * dw;

    const tbody = h("tbody");
    for (const it of rows) {
      const kids = hasChildren(p, it.id);
      const shut = S.collapsed.has(it.id);
      const tw = kids ? h("span", { class: `tw ${shut ? "shut" : ""}`, onclick: (e) => { e.stopPropagation(); shut ? S.collapsed.delete(it.id) : S.collapsed.add(it.id); renderProject(); } }, "▾") : h("span", { class: "tw" });
      const leaves = leavesOf(p, it.id);
      const done = leaves.filter((x) => x.status === "완료").length;
      let tr;
      if (it.level === 0 && kids) {
        tr = h("tr", { class: `band ${S.sel === it.id ? "sel" : ""}`, onclick: () => openDrawer(it.id) },
          h("td", { colspan: 4 }, h("div", { class: "bandin" }, tw, h("b", { class: "bn" }, `${it.wbs}. ${it.name}`),
            h("span", { class: "sp" }), h("small", { class: "muted" }, it.planStart ? `${it.planStart} – ${it.planEnd}` : "기간 없음"))));
      } else {
        const sub = [it.deliverable ? "산출물: " + it.deliverable : "", it.planStart ? `${it.planStart} – ${it.planEnd}` : ""].filter(Boolean).join(" · ");
        tr = h("tr", { class: `${kids ? "par" : ""} ${S.sel === it.id ? "sel" : ""}`, onclick: () => openDrawer(it.id) },
          h("td", { class: "num" }, it.wbs),
          h("td", null, h("div", { class: "nml" }, tw, h("div", { class: "nmt" }, h("div", { class: "t" }, it.name), sub ? h("div", { class: "s" }, sub) : null))),
          h("td", null, it.assignees || "—"),
          kids
            ? h("td", { class: "calc" }, h("div", { class: "pp" }, h("div", { class: "meter" }, h("i", { style: `width:${pct(done, leaves.length)}%` })), pct(done, leaves.length) + "%"))
            : h("td", null, h("span", { class: `st ${isLate(it) ? "late" : it.status}` }, isLate(it) ? "지연" : it.status)));
      }
      tbody.append(tr);
    }
    const table = h("table", { class: "g" },
      h("colgroup", null, h("col", { style: "width:56px" }), h("col"), h("col", { style: "width:112px" }), h("col", { style: "width:88px" })),
      h("thead", null, h("tr", null, h("th", null, "WBS"), h("th", null, "업무 / 산출물"), h("th", null, "담당"), h("th", null, "상태"))),
      tbody);
    const grid = h("div", { class: "grid" }, table);
    if (!rows.length) grid.append(h("div", { class: "empty" }, p.items.length ? "조건에 맞는 항목이 없습니다" : "항목이 없습니다. [+ 항목] 이나 [엑셀 가져오기]로 채우세요."));

    const mrow = h("div", { class: "mrow" });
    const drow = h("div", { class: "drow" });
    const body = h("div", { class: "gbody", style: `width:${nd * dw}px` });
    let mStart = 0;
    for (let n = 0; n <= nd; n++) {
      const d = new Date(d0.getTime() + n * DAY);
      if (n === nd || (n > 0 && d.getDate() === 1)) {
        const m = new Date(d0.getTime() + mStart * DAY);
        mrow.append(h("div", { style: `width:${(n - mStart) * dw}px` }, `${m.getFullYear()}.${String(m.getMonth() + 1).padStart(2, "0")}`));
        mStart = n;
      }
      if (n < nd) {
        const off = d.getDay() === 0 || d.getDay() === 6;
        drow.append(h("div", { class: `day ${off ? "off" : ""}` }, S.scale === "week" && d.getDay() !== 1 ? "" : String(d.getDate())));
        if (off) body.append(h("div", { class: "shade", style: `left:${n * dw}px;width:${dw}px` }));
      }
    }
    const todayX = Math.round((parseDay(todayIso()) - d0) / DAY) * dw;
    body.append(h("div", { class: "today", style: `left:${todayX}px` }));
    for (const it of rows) {
      const kids = hasChildren(p, it.id);
      const row = h("div", { class: `grow ${it.level === 0 && kids ? "band" : ""} ${S.sel === it.id ? "sel" : ""}`, onclick: () => openDrawer(it.id) });
      row.append(h("span", { class: "gname" }, `${it.wbs} ${it.name}`));
      if (it.planStart && it.planEnd) {
        const left = x(it.planStart);
        const width = Math.max(dw, x(it.planEnd) - left + dw);
        if (kids) row.append(h("div", { class: "sbar", style: `left:${left}px;width:${width}px` }));
        else row.append(h("div", { class: `pb ${isLate(it) ? "late" : it.status}`, style: `left:${left}px;width:${width}px` }));
        row.append(h("div", { class: "blabel", style: `left:${left + width + 6}px` }, it.assignees || it.name));
      }
      body.append(row);
    }
    const gantt = h("div", { class: "gantt" }, h("div", { class: "ghead", style: `width:${nd * dw}px` }, mrow, drow), body);
    grid.addEventListener("scroll", () => { gantt.scrollTop = grid.scrollTop; });
    gantt.addEventListener("scroll", () => { grid.scrollTop = gantt.scrollTop; });

    const wrap = h("div", { class: `wrap mv-${S.mview}` }, grid, h("div", { class: "split" }), gantt);
    const board = h("div", { class: "board" }, wrap);
    const legend = h("div", { class: "legend" },
      h("span", null, h("i", { class: "lg 완료" }), "완료"),
      h("span", null, h("i", { class: "lg 진행" }), "진행"),
      h("span", null, h("i", { class: "lg 예정" }), "예정"),
      h("span", null, h("i", { class: "lg late" }), "지연"));
    $app.replaceChildren(top, bar, board, legend);
    if (S.sel) openDrawer(S.sel, true);
    requestAnimationFrame(scrollToday);
  }

  function setLevel(p, level) {
    S.collapsed.clear();
    if (level) {
      const n = +level;
      for (const it of p.items) if (hasChildren(p, it.id) && it.level >= n - 1) S.collapsed.add(it.id);
    }
    renderProject();
  }
  function scrollToday() {
    const g = document.querySelector(".gantt");
    const line = document.querySelector(".today");
    if (g && line) g.scrollLeft = Math.max(0, line.offsetLeft - g.clientWidth / 3);
  }

  function addItem(parentId) {
    const p = current();
    const name = prompt(parentId ? "하위 업무명" : "업무명");
    if (!name || !name.trim()) return;
    p.items.push({
      id: uid(), parentId, wbs: "", level: 0, name: name.trim(), deliverable: "", assignees: "",
      predecessor: "", planStart: todayIso(), planEnd: todayIso(), actStart: "", actEnd: "", status: "예정", note: "",
    });
    rollup(p);
    save();
    renderProject();
  }

  function openDrawer(id, keep) {
    const p = current();
    const it = p.items.find((x) => x.id === id);
    if (!it) return;
    S.sel = id;
    document.querySelectorAll(".drawer").forEach((el) => el.remove());
    const kids = hasChildren(p, id);
    const field = (label, input) => [h("label", null, label), input];
    const name = h("input", { value: it.name });
    const deliverable = h("input", { value: it.deliverable });
    const assignees = h("input", { value: it.assignees });
    const predecessor = h("input", { value: it.predecessor });
    const planStart = h("input", { type: "date", value: it.planStart, disabled: kids });
    const planEnd = h("input", { type: "date", value: it.planEnd, disabled: kids });
    const actStart = h("input", { type: "date", value: it.actStart });
    const actEnd = h("input", { type: "date", value: it.actEnd });
    const status = h("select", { disabled: kids }, ...["예정", "진행", "완료"].map((v) => h("option", { value: v, selected: it.status === v }, v)));
    const note = h("textarea", { rows: 3 }, it.note);
    const drawer = h("div", { class: "drawer" },
      h("div", { class: "dh" }, h("div", { class: "muted" }, "WBS " + it.wbs), h("b", null, it.name)),
      h("div", { class: "db" },
        h("div", { class: "f" },
          ...field("업무명", name), ...field("산출물", deliverable), ...field("담당", assignees), ...field("선행", predecessor),
          ...field("예정 시작", planStart), ...field("예정 종료", planEnd), ...field("실적 시작", actStart), ...field("실적 종료", actEnd),
          ...field("상태", status), ...field("비고", note)),
        kids ? h("p", { class: "muted" }, "상위 항목의 예정일과 상태는 하위에서 계산됩니다.") : null,
        h("div", { class: "row" },
          btn("닫기", () => { S.sel = null; drawer.remove(); renderProject(); }),
          btn("하위 추가", () => addItem(it.id)),
          btn("삭제", () => removeItem(it.id), "ax-btn--danger"),
          btn("저장", () => {
            it.name = name.value.trim() || it.name;
            it.deliverable = deliverable.value.trim();
            it.assignees = assignees.value.trim();
            it.predecessor = predecessor.value.trim();
            if (!kids) {
              it.planStart = planStart.value;
              it.planEnd = planEnd.value;
              it.status = status.value;
            }
            it.actStart = actStart.value;
            it.actEnd = actEnd.value;
            it.note = note.value.trim();
            rollup(p);
            save();
            renderProject();
            toast("저장했습니다");
          }, "ax-btn--primary"))));
    document.querySelector(".wrap")?.append(drawer);
    if (!keep) renderProject();
  }

  function removeItem(id) {
    const p = current();
    if (!confirm("이 항목과 하위 항목을 지울까요?")) return;
    const drop = new Set([id]);
    let grew = true;
    while (grew) {
      grew = false;
      for (const it of p.items) if (drop.has(it.parentId) && !drop.has(it.id)) { drop.add(it.id); grew = true; }
    }
    p.items = p.items.filter((it) => !drop.has(it.id));
    S.sel = null;
    rollup(p);
    save();
    renderProject();
  }

  const HEADER = {
    wbs: "wbs", wbs번호: "wbs", 번호: "wbs",
    task: "name", 업무명: "name", 업무: "name", 작업: "name", 작업명: "name",
    산출물: "deliverable", 담당: "assignees", 담당자: "assignees", 개발자: "assignees",
    선행: "predecessor", 선행작업: "predecessor",
    시작: "planStart", 시작예정일: "planStart", 예정시작: "planStart", 계획시작: "planStart",
    종료: "planEnd", 완료예정일: "planEnd", 예정종료: "planEnd", 계획종료: "planEnd",
    시작일: "actStart", 실적시작: "actStart", 완료일: "actEnd", 실적종료: "actEnd",
    상태: "status", 비고: "note",
  };
  const STATUS = { 예정: "예정", 대기: "예정", 진행: "진행", 진행중: "진행", "진행 중": "진행", 완료: "완료", 종료: "완료" };

  function norm(v) { return String(v || "").replace(/\s+/g, "").toLowerCase(); }
  function asDate(v) {
    if (v == null || v === "") return "";
    if (v instanceof Date && !isNaN(v)) return iso(v);
    if (typeof v === "number") {
      const d = new Date(Math.round((v - 25569) * DAY));
      return iso(d);
    }
    const s = String(v).trim().replace(/[./]/g, "-");
    const m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (m) return `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`;
    return "";
  }

  function parseSheet(rows) {
    let head = -1, map = {};
    for (let i = 0; i < Math.min(20, rows.length); i++) {
      const found = {};
      (rows[i] || []).forEach((cell, c) => {
        const key = HEADER[norm(cell)];
        if (key && found[key] == null) found[key] = c;
      });
      if (found.name != null) { head = i; map = found; break; }
    }
    if (head < 0) throw new Error("업무명 또는 Task 열이 있는 머리 줄을 찾지 못했습니다");
    const items = [];
    const byWbs = new Map();
    for (let r = head + 1; r < rows.length; r++) {
      const row = rows[r] || [];
      const name = String(row[map.name] || "").trim();
      if (!name) continue;
      const wbs = map.wbs != null ? String(row[map.wbs] || "").trim().replace(/\.$/, "") : "";
      const it = {
        id: uid(), parentId: null, wbs, level: 0, name,
        deliverable: map.deliverable != null ? String(row[map.deliverable] || "").trim() : "",
        assignees: map.assignees != null ? String(row[map.assignees] || "").trim() : "",
        predecessor: map.predecessor != null ? String(row[map.predecessor] || "").trim() : "",
        planStart: map.planStart != null ? asDate(row[map.planStart]) : "",
        planEnd: map.planEnd != null ? asDate(row[map.planEnd]) : "",
        actStart: map.actStart != null ? asDate(row[map.actStart]) : "",
        actEnd: map.actEnd != null ? asDate(row[map.actEnd]) : "",
        status: STATUS[String(map.status != null ? row[map.status] : "").trim()] || "예정",
        note: map.note != null ? String(row[map.note] || "").trim() : "",
      };
      if (wbs && /^\d+(\.\d+)*$/.test(wbs)) {
        const parentWbs = wbs.includes(".") ? wbs.slice(0, wbs.lastIndexOf(".")) : "";
        it.parentId = parentWbs ? (byWbs.get(parentWbs) || null) : null;
        byWbs.set(wbs, it.id);
      } else if (items.length) {
        it.parentId = null;
      }
      items.push(it);
    }
    if (!items.length) throw new Error("읽을 업무 줄이 없습니다");
    return items;
  }

  function importDialog(pid) {
    if (!window.XLSX) { toast("엑셀 읽기 도구를 불러오지 못했습니다"); return; }
    const mask = h("div", { class: "mask" });
    const box = h("div", { class: "modal" });
    const close = () => { mask.remove(); box.remove(); };
    mask.onclick = close;
    const file = h("input", { type: "file", accept: ".xlsx" });
    const info = h("div");
    file.onchange = async () => {
      const f = file.files[0];
      if (!f) return;
      if (f.size > 5 * 1024 * 1024) { info.replaceChildren(h("p", { class: "muted" }, "5MB 이하 .xlsx만 받습니다")); return; }
      try {
        const buf = await f.arrayBuffer();
        const wb = XLSX.read(buf, { type: "array", cellDates: true });
        const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: true, defval: "" });
        const items = parseSheet(rows);
        const previewRows = items.slice(0, 8).map((it) => h("tr", null,
          h("td", null, it.wbs), h("td", null, it.name), h("td", null, it.assignees),
          h("td", null, [it.planStart, it.planEnd].filter(Boolean).join(" ~ "))));
        const apply = () => {
          let p = pid ? S.projects.find((x) => x.id === pid) : null;
          if (!p) {
            p = { id: uid(), name: f.name.replace(/\.xlsx$/i, ""), sample: false, items: [] };
            S.projects.unshift(p);
          }
          p.items = items;
          rollup(p);
          save();
          close();
          location.hash = "#/p/" + p.id;
          toast("엑셀을 반영했습니다");
        };
        info.replaceChildren(
          h("p", null, `${items.length}줄을 읽었습니다. 반영하면 표와 간트에 바로 보입니다.`),
          h("table", { class: "preview" },
            h("thead", null, h("tr", null, h("th", null, "WBS"), h("th", null, "업무명"), h("th", null, "담당"), h("th", null, "기간"))),
            h("tbody", null, ...previewRows)),
          h("div", { class: "row" }, btn("취소", close), btn("반영", apply, "ax-btn--primary")));
      } catch (e) {
        info.replaceChildren(h("p", null, e.message || "엑셀을 읽지 못했습니다"));
      }
    };
    box.append(h("h3", null, "엑셀 가져오기"),
      h("p", { class: "muted" }, "WBS, 업무명, 담당, 시작, 종료, 상태 열이 있는 .xlsx를 올려 주세요."),
      file, info, h("div", { class: "row" }, btn("닫기", close)));
    document.body.append(mask, box);
  }

  applyTheme(currentTheme());
  load();
  ensureSample();
  window.addEventListener("hashchange", route);
  if (!location.hash) {
    const sample = S.projects.find((p) => p.sample);
    if (sample) location.hash = "#/p/" + sample.id;
    else route();
  } else route();
})();

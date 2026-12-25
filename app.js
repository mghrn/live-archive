"use strict";

const express = require("express");
const app = express();

app.set("view engine", "ejs");
app.use(express.urlencoded({ extended: true }));
app.use(express.static("public"));

const port = 8080;

// ライブ・フェスの記録
let lives = [
  {
    id: 1,
    type: "festival",
    artist: "Creepy Nuts",
    tour: "ROCK IN JAPAN FESTIVAL 2026 DAY1",
    date: "2026-09-12",
    venue: "千葉市蘇我スポーツ公園",
    seat: "",
    setlist: [
    "【Creepy Nuts】",
      "ビリケン",
      "よふかしのうた",
      "Running Wheel",
      "ちゅだい",
      "Bling-Bang-Bang-Born",
      "Mirage",
      "二度寝",
      "のびしろ",
      "オトノケ"
    ].join("\n"),
    memo: "",
    rating: 0,
    favorite: false,
    status: "attended"
  },
  {
    id: 2,
    type: "solo",
    artist: "Mrs. GREEN APPLE",
    tour: 'Mrs. GREEN APPLE Ringo Jam Tour "SHADOWS"',
    date: "2026-10-14",
    venue: "LaLa arena TOKYO-BAY",
    seat: "",
    setlist: [
      "【アンコール】",
      "lulu.",
      "ライラック"
    ].join("\n"),
    memo: "",
    rating: 0,
    favorite: false,
    status: "attended"
  },
  {
    id: 3,
    type: "festival",
    artist: "フルコース",
    tour: "HEROINES FES 2026 DAY3",
    date: "2026-03-01",
    venue: "LaLa arena TOKYO-BAY",
    seat: "",
    setlist: [
      "【フルコース】",
      "フルコースのフルコース",
      "ハイ！ オールオッケー！",
      "ターニングポイント",
      "イヤイヤイヤ！",
      "ガールズスコア"
    ].join("\n"),
    memo: "",
    rating: 0,
    favorite: false,
    status: "attended"
  }
];

// IDから記録を検索
function findLive(id) {
  const number = Number(id);

  if (!Number.isSafeInteger(number) || number < 1) {
    return undefined;
  }

  return lives.find((live) => live.id === number);
}

// フォームの入力内容を取得
function getLiveData(body) {
  return {
    type: body.type === "festival" ? "festival" : "solo",
    artist: String(body.artist || "").trim(),
    tour: String(body.tour || "").trim(),
    date: String(body.date || ""),
    venue: String(body.venue || "").trim(),
    seat: String(body.seat || "").trim(),
    setlist: String(body.setlist || "").trim(),
    memo: String(body.memo || "").trim(),
    rating: Number(body.rating),
    favorite: body.favorite === "on",
    status: body.status === "planned" ? "planned" : "attended"
  };
}

// 入力内容の確認
function isValidLive(data) {
  const validBasicData =
    data.tour.length > 0 &&
    /^\d{4}-\d{2}-\d{2}$/.test(data.date) &&
    !Number.isNaN(Date.parse(data.date)) &&
    data.venue.length > 0 &&
    Number.isInteger(data.rating) &&
    data.rating >= 0 &&
    data.rating <= 5;

  // 単独ライブはアーティスト名が必須
  if (data.type === "solo") {
    return validBasicData && data.artist.length > 0;
  }

  // フェスはアーティスト名が空欄でもOK
  return validBasicData;
}

// トップページ
app.get("/", (req, res) => {
  res.redirect("/lives");
});

// ライブ一覧
app.get("/lives", (req, res) => {
  const sortedLives = [...lives].sort((a, b) => {
    return b.date.localeCompare(a.date);
  });

  // 参戦済みの数
  const attendedCount = lives.filter(
    (live) => live.status === "attended"
  ).length;

  // 参戦予定の数
  const plannedCount = lives.filter(
    (live) => live.status === "planned"
  ).length;

  // お気に入りの数
  const favoriteCount = lives.filter(
    (live) => live.favorite
  ).length;

  // 単独ライブの数
  const soloCount = lives.filter(
    (live) => live.type === "solo"
  ).length;

  // フェスの数
  const festivalCount = lives.filter(
    (live) => live.type === "festival"
  ).length;

  res.render("live", {
    lives: sortedLives,
    attendedCount,
    plannedCount,
    favoriteCount,
    soloCount,
    festivalCount
  });
});

// 新規登録画面
app.get("/lives/create", (req, res) => {
  res.render("live_create");
});

// 新規登録処理
app.post("/lives", (req, res) => {
  const data = getLiveData(req.body);

  if (!isValidLive(data)) {
    return res.status(400).send("入力内容を確認してください");
  }

  const newId = lives.length > 0
    ? Math.max(...lives.map((live) => live.id)) + 1
    : 1;

  const newLive = {
    id: newId,
    ...data
  };

  lives.push(newLive);

  res.redirect("/lives");
});

// 詳細画面
app.get("/lives/:id", (req, res) => {
  const live = findLive(req.params.id);

  if (!live) {
    return res.status(404).send("記録が見つかりません");
  }

  res.render("live_detail", { live: live });
});

// 編集画面
app.get("/lives/:id/edit", (req, res) => {
  const live = findLive(req.params.id);

  if (!live) {
    return res.status(404).send("記録が見つかりません");
  }

  res.render("live_edit", { live: live });
});

// 更新処理
app.post("/lives/:id/update", (req, res) => {
  const live = findLive(req.params.id);

  if (!live) {
    return res.status(404).send("記録が見つかりません");
  }

  const data = getLiveData(req.body);

  if (!isValidLive(data)) {
    return res.status(400).send("入力内容を確認してください");
  }

  Object.assign(live, data);

  res.redirect(`/lives/${live.id}`);
});

// お気に入り切り替え
app.post("/lives/:id/favorite", (req, res) => {
  const live = findLive(req.params.id);

  if (!live) {
    return res.status(404).send("記録が見つかりません");
  }

  live.favorite = !live.favorite;

  res.redirect("/lives");
});

// 削除処理
app.post("/lives/:id/delete", (req, res) => {
  const live = findLive(req.params.id);

  if (!live) {
    return res.status(404).send("記録が見つかりません");
  }

  lives = lives.filter((item) => item.id !== live.id);

  res.redirect("/lives");
});

// 存在しないページ
app.use((req, res) => {
  res.status(404).send("ページが見つかりません");
});

// サーバー起動
app.listen(port, () => {
  console.log(`LIVE ARCHIVE: http://localhost:${port}/lives`);
});
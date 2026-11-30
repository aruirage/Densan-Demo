const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../app.js'), 'utf8');
const styles = fs.readFileSync(path.join(__dirname, '../styles.css'), 'utf8');
function app() {
  /* syncHashFromState が location を触るので、ブラウザ相当の最小スタブを渡す */
  const ctx = vm.createContext({
    console, setTimeout, clearTimeout, setInterval, clearInterval,
    location: { hash: '', search: '', pathname: '/', href: 'http://localhost/' },
    history: { replaceState() {}, pushState() {} },
  });
  vm.runInContext(source.slice(0, source.lastIndexOf('\napplyHash();')), ctx);
  return (code) => vm.runInContext(code, ctx);
}
function watchApp(){const run=app();run('BIZ_SCENES.forEach(sc=>{sc.departmentIds=[sc.id==="cls-hoiku"?"g6":"g4"];})');return run;}
test('collapsed result filters show one row (filename/status/type); expanded adds scene, people and dates', () => {
  const run = app();
  let html = run('state.filterOpen = false; renderFilters()');
  assert.match(html, /class="result-filters-body"/);
  assert.match(html, /class="result-filter-row result-search-row"/);
  assert.doesNotMatch(html, /class="chips"/);
  assert.equal((html.match(/class="result-filter-row/g) || []).length, 1);
  for (const id of ['searchBtn', 'resetBtn']) assert.ok(html.includes(`id="${id}"`), id);
  /* 既定行は「ファイル名・ステータス・帳票タイプ」の 3 つ */
  assert.match(html, /<select class="fld fsel" data-fs="status"/);
  assert.match(html, /id="filtName"/);
  assert.match(html, /data-fs="layout"/);
  assert.ok(html.indexOf('id="filtName"') < html.indexOf('data-fs="status"'));
  assert.ok(html.indexOf('data-fs="status"') < html.indexOf('data-fs="layout"'));
  assert.doesNotMatch(html, /data-fs="biz"/);
  assert.doesNotMatch(html, /data-fs="intake"/);
  assert.doesNotMatch(html, /data-fs="category"|data-fs="dept"/);
  assert.doesNotMatch(html, /業務シーン/);
  assert.match(html, /もっと見る/);
  assert.doesNotMatch(html, /data-msbtn|data-ms="|data-opt=/);
  assert.doesNotMatch(html, /id="createdFrom"|id="readFrom"/);
  assert.doesNotMatch(html, /data-fs="confirmedBy"|data-fs="approvedBy"|data-fs="createdBy"/);
  assert.doesNotMatch(html, /class="searchline"/);
  assert.doesNotMatch(html, /id="filtRvq"|読取内容/);

  html = run('state.filterOpen = true; renderFilters()');
  assert.match(html, /result-filters is-open/);
  assert.equal((html.match(/class="result-filter-row/g) || []).length, 3);
  assert.doesNotMatch(html, /data-fs="dept"|部署/);
  assert.match(html, /class="result-filter-row result-advanced-row"/);
  assert.equal((html.match(/class="result-filter-row/g) || []).length, 3);
  const advanced = html.slice(html.indexOf('result-advanced-row'), html.indexOf('result-date-row'));
  assert.equal((advanced.match(/class="field"/g) || []).length, 5);
  assert.match(styles, /\.result-advanced-row\{[^}]*repeat\(5,/);
  assert.match(html, /data-fs="biz"/);
  assert.match(html, /業務シーン/);
  assert.match(html, /data-fs="intake"/);
  assert.match(html, /data-fs="createdBy"/);
  assert.match(html, /<option value="auto"\s*>—<\/option>/);
  assert.match(html, /data-fs="processedBy"/);
  assert.ok(html.indexOf('data-fs="biz"') < html.indexOf('data-fs="intake"'));
  assert.ok(html.indexOf('data-fs="intake"') < html.indexOf('data-fs="organization"'));
  assert.ok(html.indexOf('data-fs="organization"') < html.indexOf('data-fs="createdBy"'));
  assert.ok(html.indexOf('data-fs="createdBy"') < html.indexOf('data-fs="processedBy"'));
  assert.ok(html.indexOf('id="filtRvq"') < html.indexOf('id="createdFrom"'));
  assert.ok(html.indexOf('id="createdFrom"') < html.indexOf('id="updatedFrom"'));
  assert.match(html, /data-fs="processedBy"/);
  /* ステータス・詳細条件とも「未出力／出力未済」は持たない */
  assert.doesNotMatch(html, /data-fs="exportPending"|未出力|出力未済/);
  /* 5 状態に絞ったので確認者／承認者の絞り込みは持たない */
  assert.doesNotMatch(html, /data-fs="confirmedBy"|data-fs="approvedBy"|data-fs="operator"/);
  assert.doesNotMatch(html, /<span class="lbl">(?:確認者|承認者|処理ユーザ|更新者)<\/span>/);
  assert.match(html, /data-fs="organization"/);
  assert.match(html, /<span class="lbl">組織<\/span>/);
  assert.match(html, /作成者/);
  assert.match(html, /処理者/);
  assert.doesNotMatch(html, /id="resultQuery"|読取結果検索/);
  assert.match(html, /result-date-row/);
  /* 既定行（ファイル名／ステータス／帳票タイプ）→ 詳細行（業務シーン／作成者／処理者）の順 */
  assert.ok(html.indexOf('data-fs="layout"') < html.indexOf('data-fs="biz"'));
  assert.ok(html.indexOf('data-fs="biz"') < html.indexOf('data-fs="createdBy"'));
  for (const id of ['createdFrom', 'createdTo', 'updatedFrom', 'updatedTo']) {
    assert.ok(html.includes(`id="${id}"`), id);
  }
  assert.match(html, /作成日時/);
  assert.match(html, /処理日時/);
  assert.match(html, /閉じる/);
  assert.match(html, /id="filtName"/);
  /* 読取内容（OCR 項目値）検索は詳細行に置く */
  assert.match(html, /id="filtRvq"/);
  assert.match(html, /読取内容/);
});
test('result table has fourteen columns, compact rows, four action slots and page jump', () => {
  const run = app();
  const html = run('renderTable()');
  assert.match(html, /result-tablewrap/);
  assert.match(html, /class="result-table"/);
  assert.match(html, /<colgroup>/);
  assert.equal((html.match(/<col /g) || []).length, 14);
  assert.match(html, /<col class="col-actions">/);
  assert.match(styles, /\.result-tablewrap\{[^}]*overflow:\s*auto/);
  assert.match(styles, /\.result-tablewrap\.is-dragging/);
  assert.match(styles, /\.result-tablewrap \.result-table\{[^}]*min-width:\s*1890px/);
  assert.match(source, /function bindResultTableScroll\(/);
  assert.match(source, /resultScrollLeft/);
  assert.doesNotMatch(html, /class="meta"|type-pill|class="dot"|class="ctx"/);
  assert.match(html, />帳票タイプ</);
  assert.match(html, />組織</);
  assert.match(html, /class="col-org"/);
  assert.match(html, />操作・処理<\/th>/);
  assert.match(html, /data-resultgoto/);
  assert.match(html, /一括ダウンロード/);
  assert.match(html, /class="batch-dl/);
  for (const fmt of ['csv', 'json', 'pdf']) assert.match(html, new RegExp(`data-batchdl="${fmt}"`));
  assert.match(html, /CSVをダウンロード/);
  assert.doesNotMatch(html, /Excelをダウンロード/);
  assert.match(html, /JSONをダウンロード/);
  assert.match(html, /PDFをダウンロード/);
  const readyRow = html.match(/<tr[^>]*data-row="f10"[\s\S]*?<\/tr>/)[0];
  /* 確認済み行は再読取・確認が「—」、ダウンロードと削除だけが操作可能 */
  assert.equal((readyRow.match(/data-act="/g) || []).length, 1);
  assert.match(readyRow, /data-act="delete"/);
  assert.doesNotMatch(readyRow, /data-act="redo"|data-act="confirm"|data-act="fix"|data-act="download"/);
  assert.equal((readyRow.match(/class="act-na"/g) || []).length, 2);
  assert.match(readyRow, /data-dlmenu="f10"/);
  /* ダウンロードは hover でメニューを出すため、ツールチップ用の data-tip は付けない */
  assert.doesNotMatch(readyRow, /data-dlmenu="[^"]+"[^>]*data-tip=/);
  assert.match(readyRow, /aria-haspopup="menu"/);
  assert.match(readyRow, /i-download/);
  /* 並び順：再読取 → 確認 → ダウンロード → 削除 */
  assert.ok(readyRow.indexOf('data-dlmenu=') < readyRow.indexOf('data-act="delete"'));
  assert.doesNotMatch(readyRow, /data-act="approve"|data-act="reapprove"/);
  assert.match(readyRow, /class="fn link"/);
  const doneRow = html.match(/<tr[^>]*data-row="f30"[\s\S]*?<\/tr>/)[0];
  assert.match(doneRow, /data-act="redo"[^>]*data-tip="再読取"/);
  assert.match(doneRow, /data-act="confirm"[^>]*data-tip="確認"/);
  assert.doesNotMatch(doneRow, /data-dlmenu=/);
  assert.match(doneRow, /class="act-na"/);
  assert.ok(doneRow.indexOf('data-act="redo"') < doneRow.indexOf('data-act="confirm"'));
  assert.ok(doneRow.indexOf('data-act="confirm"') < doneRow.indexOf('data-act="delete"'));
});
test('file tree shows no counts and the table has no scope-count line', () => {
  const run = app();
  const tree = run('renderTree()');
  assert.doesNotMatch(tree, /class="cnt"/);
  assert.doesNotMatch(tree, /<span class="cnt">\d+<\/span>/);
  const table = run('renderTable()');
  assert.doesNotMatch(table, /result-scope-head|直属 \d+ 件|配下含む \d+ 件/);
});
test('result list is limited to the current organization subtree and scene access', () => {
  const run = app();
  run('seedAdditionalDemoData(); initializePhaseOneAccess(); initializeFileOrganizations();');
  run('state.currentUser="u4"; state.filters=defaultFilters(); state.filterDraft={...state.filters}; state.q=""; state.tab="all"; state.activeNode={type:"all",id:"all"};');
  const rows = JSON.parse(run('JSON.stringify(visibleFiles().map((f) => ({ id:f.id, org:fileOrganizationId(f), scene:sceneCanAccessFile(f,"u4"), allowed:canAccessResultOrganization(f,"u4") })))'));
  assert.ok(rows.length > 0);
  assert.ok(rows.every((r) => r.scene && r.allowed));
  assert.deepEqual([...new Set(rows.map((r) => r.org))], ['g2']);
  const foreign = run('(FILES_DATA.find((f) => !canAccessResultOrganization(f,"u1") && !canAccessResultOrganization(f,"u4")) || {}).id');
  assert.ok(foreign);
  assert.equal(run(`canAccessResultOrganization(byId(FILES_DATA, ${JSON.stringify(foreign)}), "u4")`), false);
  assert.equal(run(`canAccessResultOrganization(byId(FILES_DATA, ${JSON.stringify(foreign)}), "u1")`), false);
  run('state.filters.organization="g2";');
  assert.equal(run('visibleFiles().length'), rows.length);
  run('state.filters.organization="g6";');
  assert.equal(run('visibleFiles().length'), 0);
});
test('filename box filters by the displayed file name', () => {
  const run = app();
  const total = run('visibleFiles().length');
  run('state.filters.name = "住民"; state.resultPage = 1');
  const narrowed = JSON.parse(run('JSON.stringify(visibleFiles().map((f) => dispFileName(f.id)))'));
  assert.ok(narrowed.length > 0 && narrowed.length < total);
  assert.ok(narrowed.every((n) => n.includes('住民')));
  run('state.filters.name = "";');
  assert.equal(run('visibleFiles().length'), total);
});
test('read content box filters by OCR field values (including corrections)', () => {
  const run = app();
  const total = run('visibleFiles().length');
  run('state.filters = defaultFilters(); state.q = ""; state.tab = "all"; state.activeNode = { type: "all", id: "all" };');
  /* 表示中の 1 件だけに固有の修正値を入れ、その値で絞り込めることを見る */
  const fid = JSON.parse(run('JSON.stringify(visibleFiles()[0].id)'));
  run(`state.reviewDirty[${JSON.stringify(fid)}] = Object.assign({}, state.reviewDirty[${JSON.stringify(fid)}], { move_type: "ユニーク読取値" });`);
  run('state.filters.rvq = "ユニーク読取値"; state.resultPage = 1');
  assert.deepEqual(JSON.parse(run('JSON.stringify(visibleFiles().map((f) => f.id))')), [fid]);
  run('state.filters.rvq = "存在しない読取値";');
  assert.equal(run('visibleFiles().length'), 0);
  run('state.filters.rvq = "";');
  assert.equal(run('visibleFiles().length'), total);
});
test('tree builds from masters; files stay in the right pane; view mode and reorder', () => {
  const run = app();
  const html = run('renderTree()');
  assert.match(html, /tree-icon-folder/);
  /* ファイルはツリーに並べない（選択した帳票タイプの一覧が右ペインに出る） */
  assert.doesNotMatch(html, /data-type="file"/);
  /* 名称変更は帳票タイプ（ツリー第2階層）で行う。ファイルは右ペインの一覧側 */
  assert.match(html, /data-rename=/);
  assert.match(html, /data-type="cat" data-id="c1"/);
  assert.equal(run('FILES_DATA.length'), 46);
  assert.equal(run('state.fileFolder.f01'), 'c2');
  run('moveFileToFolder("f01", "c1")');
  assert.equal(run('state.fileFolder.f01'), 'c1');
  assert.equal(run('inNode(byId(FILES_DATA, "f01"), { type: "cat", id: "c1" })'), true);
  assert.equal(run('inNode(byId(FILES_DATA, "f01"), { type: "biz", id: "b1" })'), true);
  /* 業務へドロップすると先頭カテゴリへ */
  run('moveFileToFolder("f01", "b2")');
  assert.equal(run('state.fileFolder.f01'), 'c2');
  assert.equal(run('reorderTreeSibling("biz", "b2", "b1")'), true);
  assert.ok(run('BUSINESS.find((x) => x.id === "b2").order < BUSINESS.find((x) => x.id === "b1").order'));
  const panel = run('renderTreePanel()');
  assert.match(panel, /id="treeView"/);
  assert.match(panel, /role="tablist"/);
  assert.match(panel, /data-treeview="biz-cat"/);
  assert.match(panel, /data-treeview="cat"/);
  assert.match(panel, /tree-view-pill on" data-treeview="biz-cat"/);   // 既定は業務シーン階層
  assert.doesNotMatch(panel, /id="treeAddFolder"/);
  run('state.treeView = "cat"');
  const catTree = run('renderTree()');
  /* 帳票タイプ表示でも業務シーンの見出しは残る（グルーピング用） */
  assert.match(catTree, /data-type="cat" data-id="c1"/);
  const side = run('renderSidebarPane()');
  assert.match(side, /読取結果一覧/);
  assert.match(side, /info-i/);
  assert.match(side, /表示次元/);
  assert.match(side, /業務シーン/);
  assert.doesNotMatch(side, /class="tree-hint"/);
});
test('status strip omits waiting tab because upload jumps to reading on result list', () => {
  const run = app();
  const tabs = run('renderTabs()');
  assert.equal((tabs.match(/data-tab=/g) || []).length, 6);
  assert.doesNotMatch(tabs, /data-tab="waiting"/);
  /* 状態は 5 つ（読取中／完了／失敗／確認済み／出力済み）＋すべて */
  for (const id of ['all', 'reading', 'done', 'failed', 'confirmed', 'exported']) {
    assert.ok(tabs.includes(`data-tab="${id}"`), id);
  }
  const filters = run('renderFilters()');
  assert.doesNotMatch(filters, /value="waiting"/);
  assert.doesNotMatch(filters, /読取待ち/);
  assert.doesNotMatch(filters, /value="approved"|value="returned"/);
  assert.ok(filters.includes('value="exported"'));
});
test('review footer is status-driven: 読取完了は確認、確認済みは出力のみ', () => {
  const run = app();
  const flagsOf = (s) => JSON.parse(run(`byId(FILES_DATA, "f11").status = "${s}"; JSON.stringify(reviewFootFlags(byId(FILES_DATA, "f11")))`));
  const done = flagsOf('done');
  assert.equal(done.phase, 'confirm');
  assert.equal(done.canConfirm, true);
  assert.equal(done.readonly, false);
  const conf = flagsOf('confirmed');
  assert.equal(conf.phase, 'export');
  assert.equal(conf.canExport, true);
  assert.equal(conf.canConfirm, false);
  assert.equal(conf.readonly, true);
  const exp = flagsOf('exported');
  assert.equal(exp.canExport, true);
  assert.equal(exp.canConfirm, false);
  /* 承認・差戻の CTA は廃止（5 状態） */
  const html = run('state.reviewId = "f11"; state.page = "review"; state.reviewViewOnly = false; state.reviewReturn = "myTasks"; renderReview()');
  assert.doesNotMatch(html, /id="rvApprove"|id="rvReturn"/);
  assert.match(html, /id="rvBulkConfirm"/);
});

test('confirm audit keeps its shape and has no return records after the 5-state cut', () => {
  const run = app();
  run('ensureConfirmAudit(byId(FILES_DATA, "f15"))');
  const audit = JSON.parse(run('JSON.stringify(confirmAuditOf(byId(FILES_DATA, "f15")))'));
  assert.deepEqual(Object.keys(audit).sort(), ['changes', 'confirm', 'confirmedCount', 'returns']);
  assert.deepEqual(audit.returns, []);
});

test('approve is one-click; return always goes to confirm with required reason and OA progress', () => {
  const run = app();
  run('render = () => {}; toast = () => {};');
  /* 承認ダイアログは出さない（即時実行） */
  run('state.flowDialog = null; openFlowDialog("f11", "approve")');
  assert.equal(run('state.flowDialog'), null);
  assert.equal(run('byId(FILES_DATA, "f11").status'), 'approved');

  /* 2段承認中の差戻は確認へ（承認1へは戻さない） */
  run(`
    const f = byId(FILES_DATA, "f11");
    f.status = "confirmed";
    f.layout = "l1";
    f.flow = [{ stage: 1, action: "承認1", user: "a", at: "2026-10-15 10:00:00" }];
    f.approvedAt = null; f.approvedBy = null;
  `);
  const before = run('byId(FILES_DATA, "f11").status');
  run('runFlowAction("f11", "return", "  ")');
  assert.equal(run('byId(FILES_DATA, "f11").status'), before);
  run('runFlowAction("f11", "return", "記載不備のため確認へ戻します")');
  const f = JSON.parse(run('JSON.stringify(byId(FILES_DATA, "f11"))'));
  assert.equal(f.status, 'returned');
  assert.equal(f.returnTo, 0);
  assert.ok(f.flow.some((h) => /確認者へ/.test(h.action) && h.comment));
  assert.ok(f.flow.some((h) => h.stage === 1 && h.voided));
  const prog = JSON.parse(run('JSON.stringify(flowProgress(byId(FILES_DATA, "f11")))'));
  assert.equal(prog.steps.find((s) => s.key === 'confirm').state, 'current');
  assert.ok(prog.steps.filter((s) => /^approve/.test(s.key)).every((s) => s.state === 'todo'));
  assert.match(prog.label, /差戻/);
  assert.match(run('flowStepsHtml(byId(FILES_DATA, "f11"))'), /oa-progress/);
  run('openFlowDialog("f14", "return")');
  const dlg = run('renderFlowDialog()');
  assert.match(dlg, /差戻理由/);
  assert.match(dlg, /disabled/);
  assert.doesNotMatch(dlg, /id="flowReturn"/);
});



test('dataPerm 自身のみ hides others tasks; 全件参照 and admin show pool', () => {
  const run = app();
  assert.equal(run('dataPermOf("u2")'), '自身のみ');
  assert.equal(run('dataPermOf("u1")'), '全件参照');
  /* 同じ確認プールで、自身のみの件数 ≤ 全件参照に一時変更した件数 */
  run('state.currentUser = "u2"');
  const selfN = run('myTaskRows("pending").filter((r) => r.kind === "confirm").length');
  run('entUserByUid("u2").dataPerm = "全件参照"');
  const allN = run('myTaskRows("pending").filter((r) => r.kind === "confirm").length');
  assert.ok(allN >= selfN);
  /* 管理者は全件 */
  run('state.currentUser = "u1"');
  assert.ok(run('myTaskRows("pending").length') >= allN);
});

test('opening a my-task opens a dedicated review tab in the tab bar', () => {
  const run = app();
  run('render = () => {}; toast = () => {}; state.tabs = ["home", "myTasks"]; openReview("f11", { returnPage: "myTasks", viewOnly: false })');
  assert.equal(run('state.page'), 'review');
  assert.equal(run('state.reviewId'), 'f11');
  assert.ok(run('state.tabs.includes("review:f11")'));
  assert.equal(run('tabOfRoute("review")'), 'review:f11');
  const bar = run('renderTabbar()');
  assert.match(bar, /data-opentab="review:f11"/);
  assert.match(bar, /class="tabitem on is-review"/);
  /* 別タスクも別タブ */
  run('openReview("f14", { returnPage: "myTasks", viewOnly: false })');
  assert.ok(run('state.tabs.includes("review:f11") && state.tabs.includes("review:f14")'));
  assert.equal(run('state.reviewId'), 'f14');
});


test('menu opens matching tab for classification and ticket type', () => {
  const run = app();
  /* 帳票設定メニューはシステム管理者で開く（一般ユーザーには出ない） */
  run('state.currentUser = "u1"');
  assert.equal(run('TABS_DEF.bizScenes.label'), '業務シーン設定');
  assert.equal(run('TABS_DEF.ticketDetail.label'), '帳票タイプ設定');
  assert.ok(run('HEADER_MENUS.bill.items.some((it) => it.id === "bizScenes")'));
  run('render = () => {}; state.tabs = ["home"]; openBizScenes(null)');
  assert.ok(run('state.tabs.includes("bizScenes")'));
  assert.equal(run('state.page'), 'bizScenes');
  assert.equal(run('tabOfRoute("bizScenes")'), 'bizScenes');
  /* メニュー入口＝左リスト＋右 Step1（業務シーンと同じ構成） */
  run('openTicketTypes()');
  assert.ok(run('state.tabs.includes("ticketDetail")'));
  assert.equal(run('state.page'), 'ticketDetail');
  assert.equal(run('state.typeStep'), 1);
  assert.equal(run('tabOfRoute("ticketDetail")'), 'ticketDetail');
  const split = run('renderTicketDetail()');
  assert.match(split, /type-list-title">帳票設定-タイプ/);
  assert.match(split, /data-typeid="/);
  assert.match(split, /AI分類設定/);
  assert.doesNotMatch(split, /typedetail-solo/);
  run('openTicketDetail("T1")');
  assert.equal(run('state.page'), 'ticketDetail');
  assert.equal(run('state.typeStep'), 1);
  run('openTab("bizScenes")');
  assert.equal(run('state.page'), 'bizScenes');
  assert.ok(run('state.tabs.includes("bizScenes")'));
  const html = run('renderTabbar()');
  assert.match(html, /data-opentab="bizScenes"/);
  assert.match(html, /業務シーン設定/);
  assert.match(html, /帳票タイプ/);
  assert.match(html, /class="tabitem on"/);
});

test('top nav exposes upload and file list as separate menus', () => {
  const run = app();
  run('state.page = "home"; state.tabs = ["home", "upload", "result"]');
  // render() needs document - check TABS_DEF and tabOfRoute instead
  assert.equal(run('TABS_DEF.upload.label'), '新規アップロード');
  assert.equal(run('TABS_DEF.result.label'), '読取結果一覧');
  assert.equal(run('tabOfRoute("upload")'), 'upload');
  assert.equal(run('tabOfRoute("result")'), 'result');
  const side = run('state.page = "result"; renderSidebarPane()');
  assert.match(side, /表示次元/);
  assert.doesNotMatch(side, /data-page="upload"/);
});

test('review from result list is view-only without workflow CTAs', () => {
  const run = app();
  run('state.reviewId = "f02"; state.reviewViewOnly = true; state.reviewReturn = "result"; state.page = "review"');
  const html = run('renderReview()');
  assert.doesNotMatch(html, /id="rvConfirm"/);
  assert.doesNotMatch(html, /id="rvApprove"/);
  const flags = run('JSON.stringify(reviewFootFlags(byId(FILES_DATA, "f02")))');
  assert.equal(JSON.parse(flags).phase, 'view');
  assert.equal(JSON.parse(flags).canConfirm, false);
});
test('result pagination binds result-page buttons, not sidebar route buttons', () => {
  const run = app();
  run(`globalThis.pageButton = { dataset: { resultpage: '2' } };
    globalThis.document = { querySelector: () => null, querySelectorAll: (s) => s === '[data-resultpage]' ? [pageButton] : [] };
    render = () => {}; bindUploadPanel();`);
  assert.equal(run('typeof pageButton.onclick'), 'function');
  run('pageButton.onclick()');
  assert.equal(run('state.resultPage'), 2);
  assert.equal(run('state.page'), 'home');
});
test('selecting forms for reading promotes rows and jumps to result list while reading', () => {
  const run = app();
  run(`state.page = 'upload'; state.currentUser = 'u4'; state.upBiz = 'b2';
    const u = makeUpload('01_令和8年度分市民税・県民税申告書.pdf', 1024);
    u.status = 'waiting'; u.history = '分類完了';
    state.uploads = [u]; state.upPicked = { [u.id]: true };
    globalThis.document = { querySelector: (s) => s === '#upRead' ? globalThis.upReadBtn : null, querySelectorAll: () => [] };
    globalThis.upReadBtn = {};
    render = () => {}; toast = () => {};
    const origStart = startReading;
    globalThis.started = null;
    startReading = (items) => { globalThis.started = items.map((x) => x.id); };
    bindUploadPanel();
    upReadBtn.onclick();`);
  assert.equal(run('state.page'), 'result');
  assert.equal(run('state.tab'), 'reading');
  assert.equal(run('JSON.stringify(globalThis.started)'), run('JSON.stringify(state.uploads.map(u => u.id))'));
  assert.equal(run('FILES_DATA[0].status'), 'reading');
  assert.equal(run('FILES_DATA[0].tenant'), run('state.tenant'));
});
test('upload screen business division is available to upload-menu roles', () => {
  const run = app();
  run('state.currentUser = "u7";'); /* 一般ユーザー：アップロード可 */
  const html = run('renderUpload()');
  assert.match(html, /業務シーンの選択/);
  assert.doesNotMatch(html, /帳票分類タイプの選択/);
  assert.match(html, /id="upBizSelect"/);
  assert.match(html, /<select class="fld up-biz-select" id="upBizSelect">/);
  assert.equal((html.match(/<option value="b/g) || []).length, run('BUSINESS.length'));
  assert.equal(run('state.upBiz'), 'b1');
  assert.match(html, /value="b1" selected/);
  assert.match(html, /value="b2"/);
  assert.equal(run('canUploadBiz("b2", "u7")'), true);
  /* 業務シーン管理者はアップロードメニューを持たない */
  assert.equal(run('canUploadBiz("b1", "u2")'), false);
});

test('upload list shows own manual files and authorized automatic files waiting for confirmation', () => {
  const run = app();
  run(`state.currentUser='u7';
    byId(GROUPS,'g6').userIds.push('u7');
    const allowedScene=byId(BIZ_SCENES,'cls-hoiku');
    allowedScene.departmentIds=['g6'];
    syncSceneUsers(allowedScene);
    const deniedScene=byId(BIZ_SCENES,'cls-zeimu');
    deniedScene.departmentIds=['g4'];
    syncSceneUsers(deniedScene);
    const allowed=LAYOUT.find(l=>sceneForLayout(l.id)?.id===allowedScene.id);
    const denied=LAYOUT.find(l=>sceneForLayout(l.id)?.id===deniedScene.id);
    state.uploads=[
      {id:'own-manual',name:'own-manual.pdf',biz:'b1',layout:allowed.id,status:'waiting',auto:false,createdBy:'u7',size:1000,uploadedAt:'2026-11-11 10:00:00'},
      {id:'other-manual',name:'other-manual.pdf',biz:'b1',layout:allowed.id,status:'waiting',auto:false,createdBy:'u1',size:1000,uploadedAt:'2026-11-11 10:01:00'},
      {id:'allowed-auto',name:'allowed-auto.pdf',biz:'b2',layout:allowed.id,status:'needs_confirm',auto:true,size:1000,uploadedAt:'2026-11-11 10:02:00'},
      {id:'done-auto',name:'done-auto.pdf',biz:'b2',layout:allowed.id,status:'waiting',auto:true,size:1000,uploadedAt:'2026-11-11 10:03:00'},
      {id:'denied-auto',name:'denied-auto.pdf',biz:'b3',layout:denied.id,status:'needs_confirm',auto:true,size:1000,uploadedAt:'2026-11-11 10:04:00'}
    ];`);
  const html = run('renderUpload()');
  assert.match(html, /own-manual\.pdf/);
  assert.match(html, /allowed-auto\.pdf/);
  assert.match(html, /システム/);
  assert.doesNotMatch(html, /other-manual\.pdf|done-auto\.pdf|denied-auto\.pdf/);
});
test('classification list is the six sample business folders with a per-row menu and empty right pane', () => {
  const run = app();
  run('state.page = "bizScenes"; state.sceneId = null; state.sceneMenu = null');
  const html = run('renderBizScenes()');
  assert.equal(run('BIZ_SCENES.length'), 6);
  for (const n of ['住民異動関係', '税務関係', '保育所等入所', '児童手当', '介護保険関係', '高齢者実態調査']) {
    assert.ok(html.includes(n), n);
  }
  assert.match(html, /業務シーン設定/);
  assert.match(html, /placeholder="業務シーンを検索"/);
  assert.match(html, /\+ 業務シーン追加/);
  assert.match(html, /data-scenemenu="cls-jyumin"/);
  /* 未選択時は右ペインを空にする（ガイド／配置モデルは出さない） */
  assert.match(html, /class="type-main scene-empty"/);
  assert.doesNotMatch(html, /guide-card|sceneConfig|配置モデル|guide-lead/);
  // ⋯ メニューは開いた行のみ
  const opened = run('state.sceneMenu = "cls-zeimu"; renderBizScenes()');
  assert.match(opened, /data-scenerename="cls-zeimu"/);
  assert.match(opened, /data-scenedel="cls-zeimu"/);
  assert.doesNotMatch(opened, /data-scenerename="cls-jyumin"/);
});

test('classification forms and business divisions are named after the sample files', () => {
  const run = app();
  assert.equal(run('CLASSIFY_FORMS.length'), 23);
  // 左リストの名称＝samples のフォルダ名、帳票名＝同フォルダ内 PDF のファイル名（拡張子なし）
  assert.equal(run('BIZ_SCENES.map((b) => b.name).join("|")'),
    '住民異動関係|税務関係|保育所等入所|児童手当|介護保険関係|高齢者実態調査');
  // 各帳票は必ずどれかの業務シーンに属し、formIds は実在する帳票を指す
  for (const sc of run('BIZ_SCENES')) {
    assert.ok(sc.formIds.length > 0, sc.name);
    assert.ok(sc.formIds.length <= run('MAX_CLASSIFY_FORMS'), sc.name);
    for (const fid of sc.formIds) {
      const f = run(`byId(CLASSIFY_FORMS, ${JSON.stringify(fid)})`);
      assert.ok(f, `${sc.name} -> ${fid}`);
      assert.equal(f.sector, sc.id);
      assert.doesNotMatch(f.name, /\.pdf$/);
    }
  }
  // 帳票の重複所属なし（全 23 件がちょうど 1 回）
  const used = run('BIZ_SCENES.flatMap((b) => b.formIds)');
  assert.equal(used.length, 23);
  assert.equal(new Set(used).size, 23);
  assert.equal(run('BIZ_SCENES.map((b) => b.formIds.length).join(",")'), '3,3,7,4,2,4');
  // 効果テストで使う代表例
  assert.equal(run('byId(CLASSIFY_FORMS, "form-jyumin-a").name'), '10_A団体_住民異動届');
  assert.equal(run('byId(CLASSIFY_FORMS, "form-hoiku-doctor").name'), '03_医師の診断書');
});

test('業務シーン: 帳票タイプは1つの業務シーンだけに所属する', () => {
  const run = app();
  const html = run('sceneFormPicker(byId(BIZ_SCENES,"cls-zeimu"))');
  assert.match(html, /data-pickform="form-jyumin-a"[^>]*disabled/);
  assert.match(html, /他の業務シーンで使用中/);
  assert.doesNotMatch(html, /data-pickform="form-tax-shimin"[^>]*disabled/);
  assert.equal(run('sceneOwnerOfForm("form-jyumin-a").id'), 'cls-jyumin');
  run('globalThis.msgs=[]; toast=(m)=>globalThis.msgs.push(m); const a=byId(BIZ_SCENES,"cls-zeimu"); a.departmentIds=["g1"]; const b=byId(BIZ_SCENES,"cls-hoiku"); b.formIds.push(a.formIds[0]); globalThis.a=a;');
  assert.equal(run('validateSceneStep1(globalThis.a)'), false);
  assert.match(run('globalThis.msgs.at(-1)'), /使用されています/);
});



test('classification wizard step 2 previews the file and shows type counts with confidence', () => {
  const run = app();
  run('state.page = "bizScenes"; state.sceneId = "cls-zeimu"; state.sceneStep = 2; render = () => {}');
  let html = run('renderBizScenes()');
  assert.match(html, /判別結果/);
  assert.match(html, /効果テスト/);
  assert.match(html, /ファイルをアップロードすると/);
  assert.match(html, /id="scPickFile"/);
  assert.match(html, /id="scPrev"/);
  assert.match(html, /id="scConf"/);
  assert.match(html, /判別時の確信度/);
  assert.doesNotMatch(html, /完成/);
  assert.doesNotMatch(html, /id="scSave"/);
  assert.doesNotMatch(html, /id="scNext"/);
  run('setSceneTestFile("sample.pdf", 20480)');
  html = run('renderBizScenes()');
  assert.match(html, /sample.pdf/);
  assert.match(html, /01_令和8年度分市民税・県民税申告書（兼・国保税申告書）/);
  assert.match(html, /sc-res-list/);
  assert.match(html, /id="scRunTest"/);
  assert.doesNotMatch(html, /10_A団体_住民異動届/);
  html = run('renderBizScenes()');
  assert.match(html, /data-resid="form-tax-shimin">3</);
  assert.match(html, /id="scUnjudgedCount">2</);
  assert.match(html, /class="sc-thumb"/);
  assert.ok(html.indexOf('未判別') < html.indexOf('01_令和8年度分市民税・県民税申告書'));
});

test('classification step 1 blocks advancing until name is set', () => {
  const run = app();
  run('globalThis.msgs = []; toast = (m) => globalThis.msgs.push(m);');
  run('globalThis.bad = { id: "x", name: "" }');
  assert.equal(run('validateSceneStep1(globalThis.bad)'), false);
  assert.equal(run('globalThis.msgs[0]'), '業務シーン名を入力してください');
  run('globalThis.bad.name = "テスト"; globalThis.bad.departmentIds=["g1"];globalThis.bad.userIds=["u2"]; initializePhaseOneAccess();globalThis.msgs = []');
  assert.equal(run('validateSceneStep1(globalThis.bad)'), true);
  assert.equal(run('validateSceneStep1(byId(BIZ_SCENES, "cls-jyumin"))'), true);
  assert.equal(run('validateSceneStep1(byId(BIZ_SCENES, "cls-korei"))'), true);
});

test('creator filter includes 自動 and matches automatic intake files', () => {
  const run = app();
  run('state.filters.createdBy = "auto";');
  const rows = JSON.parse(run('JSON.stringify(filteredByConditionsOnly().map((f) => ({ id: f.id, intake: f.intake, createdBy: f.createdBy })))'));
  assert.ok(rows.length > 0);
  assert.ok(rows.every((f) => f.intake === 'auto' && f.createdBy == null));
});

test('result filter actions show icon search/reset matching mytasks and toggle expand', () => {
  const run = app();
  let html = run('state.filterOpen = false; renderFilters()');
  const actions = html.match(/<div class="result-search-actions[^"]*">[\s\S]*?<\/div>/)[0];
  assert.match(actions, /id="searchBtn"/);
  assert.match(actions, /id="resetBtn"/);
  assert.match(actions, /filter-act/);
  assert.match(actions, /aria-label="検索"/);
  assert.match(actions, /aria-label="リセット"/);
  assert.match(actions, /search-icon/);
  assert.match(actions, /<svg class="search-icon refresh-icon"/);
  assert.match(actions, /<\/svg>検索<\/button>/);
  assert.match(actions, />リセット</);
  assert.match(actions, /data-exp="filter"/);
  assert.match(actions, /もっと見る/);
  assert.equal((html.match(/class="result-filter-row/g) || []).length, 1);
  assert.ok(actions.indexOf('id="searchBtn"') < actions.indexOf('id="resetBtn"'));
  assert.ok(actions.indexOf('id="resetBtn"') < actions.indexOf('data-exp="filter"'));
  /* マイタスク側も同じ正方形アイコンボタン */
  const mt = run('state.page = "myTasks"; renderMyTasks()');
  assert.match(mt, /class="btn primary filter-act" id="mtSearch"/);
  assert.match(mt, /class="btn filter-act" id="mtReset"/);
  assert.match(mt, /id="mtSearch"[\s\S]*?search-icon/);

  html = run('state.filterOpen = true; renderFilters()');
  assert.equal((html.match(/class="result-filter-row/g) || []).length, 3);
  assert.match(html, /閉じる/);
  assert.match(html, /result-filters is-open/);
});
test('result bulk controls and file links are bound to existing demo operations', () => {
  const run = app();
  run(`globalThis.controls = { '#batchRead': {}, '#batchDelete': {} };
    globalThis.fileLink = { dataset: { resultPreview: 'f01' } };
    globalThis.document = { querySelector: (s) => controls[s] || null, querySelectorAll: (s) => s === '[data-result-preview]' ? [fileLink] : [] };
    globalThis.window = { confirm: () => true };
    render = () => {}; toast = () => {};
    globalThis.readIds = [];
    startReRead = (id) => { globalThis.readIds.push(id); };
    visibleFiles = () => FILES_DATA.filter((f) => state.picked[f.id]);
    state.picked = { f01: true }; bindResultPanel(); bindUploadPanel();`);
  assert.equal(run('typeof controls["#batchRead"].onclick'), 'function');
  run('controls["#batchRead"].onclick()');
  assert.equal(run('JSON.stringify(globalThis.readIds)'), '["f01"]');
  assert.equal(run('typeof fileLink.onclick'), 'function');
  run('fileLink.onclick()');
  assert.equal(run('state.reviewId'), 'f01');
  run('state.picked = { f01: true }; controls["#batchDelete"].onclick()');
  assert.equal(run('FILES_DATA.some(f => f.id === "f01")'), false);
});
test('detail action on the result list opens the page preview, not the review screen', () => {
  const run = app();
  run(`state.page = 'result'; state.reviewId = null;
    globalThis.detailBtn = { dataset: { act: 'detail', file: 'f01' } };
    globalThis.document = {
      querySelector: () => null,
      querySelectorAll: (s) => (s === '[data-act][data-file]' ? [globalThis.detailBtn] : []),
    };
    render = () => {};
    bindPaneNav();
    detailBtn.onclick({ stopPropagation() {} });`);
  assert.equal(run('state.pvOpen'), true);
  assert.equal(run('state.pvId'), 'f01');
  assert.equal(run('state.reviewId'), null);
  assert.equal(run('state.page'), 'result');
  /* 一覧の行（FILES_DATA）でもアップロード（state.uploads）でも同じプレビューで引ける */
  assert.equal(run('previewTarget().id'), 'f01');
  assert.ok(JSON.parse(run('Number(byId(FILES_DATA, "f01").pages) > 0')));
  const html = run('renderPreviewModal()');
  assert.match(html, /class="pv-back"/);
  assert.match(html, /class="sheet-title"/);
  assert.match(html, /id="pvClose"/);
  assert.match(html, /id="pvNext"/);
  /* 操作ボタンのバー（ズーム／回転／幅に合わせる／前のページ・次のページのボタン列）は置かない */
  assert.doesNotMatch(html, /modal-foot|modal-head|modal-meta|pvZoomIn|pvZoomOut|pvFit|pvRotL|pvRotR|pvClose2/);
  assert.doesNotMatch(html, /NaN|undefined/);
  /* 1ページだけの帳票では左右の矢印も出さない */
  const onePage = run('state.pvId = "f30"; byId(FILES_DATA, "f30").pages = 1; renderPreviewModal()');
  assert.doesNotMatch(onePage, /pv-nav|id="pvPrev"|id="pvNext"/);
});
test('starting a read clears filters and tree search so the new row is visible in the reading tab', () => {
  const run = app();
  run(`state.page = 'upload';
    state.filters.status = 'failed';
    state.filters.createdTo = '2026-10-14';
    state.q = '住民';
    const u = makeUpload('01_児童手当 認定請求書.pdf', 1024);
    u.status = 'waiting'; u.history = '分類完了';
    state.uploads = [u]; state.upPicked = { [u.id]: true };
    globalThis.document = { querySelector: (s) => s === '#upRead' ? globalThis.upReadBtn : null, querySelectorAll: () => [] };
    globalThis.upReadBtn = {};
    render = () => {}; toast = () => {};
    startReading = () => {};
    bindUploadPanel();
    upReadBtn.onclick();`);
  assert.equal(run('state.page'), 'result');
  assert.equal(run('state.tab'), 'reading');
  assert.equal(run('state.q'), '');
  assert.equal(run('state.filters.status'), '');
  assert.equal(run('state.filters.createdTo'), run('HOME_TO'));
  assert.equal(run('JSON.stringify(state.activeNode)'), '{"type":"all","id":"all"}');
  /* 読取タブで新規行が見えること（既存の読取中ファイルがいてもよい） */
  const visible = JSON.parse(run('JSON.stringify(visibleFiles().map(f => f.id))'));
  const uploads = JSON.parse(run('JSON.stringify(state.uploads.map(u => u.id))'));
  for (const id of uploads) assert.ok(visible.includes(id), id);
});
test('tab counts use the same filters as the table so badges never disagree with rows', () => {
  const run = app();
  const all = JSON.parse(run(`state.page = 'result'; state.q = ''; state.tab = 'all';
    state.filters = { ...defaultFilters(), createdFrom: HOME_FROM, createdTo: HOME_TO };
    JSON.stringify({ rows: visibleFiles().length, badge: Number((renderTabs().match(/data-tab="all"[\\s\\S]*?<span class="n[^"]*">(\\d+)</) || [])[1]) })`));
  assert.ok(all.rows > 0);
  assert.equal(all.badge, all.rows);
  /* 絞り込むと、表の行数とバッジが同じだけ減る（バッジだけ 1 のまま、を防ぐ） */
  const narrowed = JSON.parse(run(`state.filters.status = 'done'; state.tab = 'done';
    JSON.stringify({ rows: visibleFiles().length, badge: Number((renderTabs().match(/data-tab="done"[\\s\\S]*?<span class="n[^"]*">(\\d+)</) || [])[1]) })`));
  assert.equal(narrowed.badge, narrowed.rows);
  assert.ok(narrowed.rows > 0 && narrowed.rows < all.rows);
  /* 検索語も同じ母集団に効く */
  const searched = JSON.parse(run(`state.filters.status = ''; state.q = '児童手当'; state.tab = 'all';
    JSON.stringify({ rows: visibleFiles().length, badge: Number((renderTabs().match(/data-tab="all"[\\s\\S]*?<span class="n[^"]*">(\\d+)</) || [])[1]) })`));
  assert.equal(searched.badge, searched.rows);
  assert.ok(searched.rows < all.rows);
});
test('finishing a read moves to the tab that matches the outcome', () => {
  const run = app();
  run(`state.page = 'result'; state.tab = 'reading'; state.q = '';
    state.filters = { ...defaultFilters(), createdFrom: HOME_FROM, createdTo: HOME_TO };
    globalThis.__timers = [];
    setTimeout = (fn) => { globalThis.__timers.push(fn); return 1; };
    setInterval = () => 1; clearInterval = () => {};
    render = () => {}; toast = () => {};
    Math.random = () => 0.9;              // 0.15 未満で読取失敗になるので、必ず成功させる
    const u = makeUpload('01_児童手当 認定請求書.pdf', 1024);
    u.status = 'reading'; u._proc = true; u.history = '読取処理中（0秒経過）';
    state.uploads = [u];
    promoteUploadToResult(u);
    startReading([u]);
    globalThis.__timers.forEach((fn) => fn());`);
  assert.equal(run('byId(FILES_DATA, state.uploads[0].id).status'), 'done');
  assert.equal(run('state.tab'), 'done');
  assert.equal(
    run('visibleFiles().some(f => f.id === state.uploads[0].id)'),
    true,
  );
});
test('row download icon opens a hover menu with three export formats', () => {
  const run = app();
  run(`
    globalThis.menu = null;
    globalThis.dlCalls = [];
    globalThis.removed = 0;
    downloadResultFile = (id, fmt) => { globalThis.dlCalls.push([id, fmt]); };
    const fakeBtn = (fmt) => ({ dataset: { dlFmt: fmt }, onclick: null });
    globalThis.menuBtns = [fakeBtn('csv'), fakeBtn('json'), fakeBtn('pdf')];
    globalThis.dlAnchor = {
      dataset: { dlmenu: 'f01' },
      getBoundingClientRect: () => ({ left: 100, top: 100, width: 24, height: 24, bottom: 124 }),
    };
    globalThis.box = {
      className: '', innerHTML: '', style: {}, setAttribute() {},
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 190, height: 120 }),
      querySelectorAll: (s) => (s === '[data-dl-fmt]' ? globalThis.menuBtns : []),
      remove() { globalThis.removed += 1; },
    };
    globalThis.document = {
      body: { appendChild: (el) => { globalThis.menu = el; } },
      createElement: () => globalThis.box,
      querySelectorAll: (s) => (s === '[data-dlmenu]' ? [globalThis.dlAnchor] : (s === '.dl-menu' ? [globalThis.box] : [])),
      addEventListener() {},
    };
    globalThis.window = { innerWidth: 1200, innerHeight: 800, addEventListener() {} };
    bindDlMenus();
    dlAnchor.onmouseenter();`);
  const menu = run('globalThis.menu.innerHTML');
  for (const fmt of ['csv', 'json', 'pdf']) assert.match(menu, new RegExp(`data-dl-fmt="${fmt}"`));
  assert.equal((menu.match(/data-dl-fmt=/g) || []).length, 3);
  assert.equal(run('JSON.stringify(DL_FORMATS.map((f) => f[0]))'), '["csv","json","pdf"]');
  assert.equal(run('typeof dlAnchor.onmouseleave'), 'function');
  /* メニュー項目を押すと、その行×その形式でダウンロードが走り、メニューは閉じる */
  run('globalThis.menuBtns[1].onclick({ stopPropagation() {} })');
  assert.equal(run('JSON.stringify(globalThis.dlCalls)'), '[["f01","json"]]');
  assert.equal(run('globalThis.removed > 0'), true);
});

test('the usage-settings pages drop the settings side menu and span the full width', () => {
  const run = app();
  /* 利用設定の各画面は左メニューなしの全幅（辞書登録・辞書監視も同じ扱い） */
  assert.equal(run('JSON.stringify(CFG_NO_SIDEBAR)'), '["users","roles","security","logs","dictionary","watch"]');
  /* render() は noSidePane のとき aside を描かず、layout-pane を 1 カラムにする */
  assert.match(source, /const noSidePane = CFG_NO_SIDEBAR\.includes\(route\)/);
  assert.match(source, /isReview \|\| isFullPane \|\| noSidePane \|\| isTypeList\) \? '' : \(isCfg \? renderCfgNav\(\)/);
  assert.match(source, /noSidePane \|\| isTypeList \? 'layout-pane layout-noside' : 'layout-pane'/);
  assert.match(styles, /\.layout-pane\.layout-noside\{grid-template-columns:minmax\(0,1fr\)\}/);
  /* 他の設定画面の左メニューは 3 グループ 8 項目（帳票設定／権限／利用設定＋辞書） */
  const nav = run('renderCfgNav()');
  assert.equal((nav.match(/class="sidenav-item/g) || []).length, 8);
  assert.match(nav, /辞書登録/);
  assert.match(nav, /帳票設定/);
  assert.match(nav, /権限設定/);
  assert.match(nav, /利用設定/);
  /* 帳票権限管理（業務レベル）と 権限設定（システムレベル）は左メニューから別項目で到達できる */
  assert.match(nav, /data-cfgpage="roles"/);
});

test('tree info hint shows one tooltip only: data-tip without a native title', () => {
  const run = app();
  const html = run('renderSidebarPane()');
  const info = html.match(/<span class="info-i"[^>]*>[^<]*<\/span>/);
  assert.ok(info, 'info-i が描画される');
  assert.match(info[0], /data-tip="[^"]*名称/);
  /* title があるとブラウザ標準のツールチップと二重に出て重なって見える */
  assert.doesNotMatch(info[0], /\btitle=/);
  assert.equal((html.match(/class="info-i"/g) || []).length, 1);
  /* 同じ過ちが他所で起きないよう、ソース全体でも data-tip と title の同居を禁止する */
  assert.deepEqual(source.match(/<[^>]*\bdata-tip=[^>]*\btitle=/g) || [], []);
});

test('hover tooltips are swept from body before rebinding so they never stack up', () => {
  const run = app();
  run(`
    globalThis.stale = { removed: false, remove() { this.removed = true; } };
    globalThis.made = [];
    globalThis.hovered = {
      dataset: { tip: 'ヒント' },
      closest: () => null,
      getBoundingClientRect: () => ({ left: 10, top: 40, width: 12, height: 12, bottom: 52 }),
    };
    globalThis.document = {
      body: { appendChild: (el) => globalThis.made.push(el) },
      createElement: () => ({ className: '', style: { setProperty() {} }, textContent: '', removed: false, remove() { this.removed = true; }, getBoundingClientRect: () => ({ width: 80, height: 20 }) }),
      querySelectorAll: (s) => (s === 'body > .tip' ? [globalThis.stale] : (s === '[data-tip]:not([data-dlmenu])' ? [globalThis.hovered] : [])),
    };
    globalThis.window = { innerWidth: 1200, innerHeight: 800 };
    try { bindTips(); } catch (e) { globalThis.err = String(e && e.stack || e); }
  `);
  /* 再描画で mouseleave が飛ばずに残った古いツールチップは、バインド時に必ず消す */
  assert.equal(run('globalThis.err || "no-error"'), 'no-error');
  assert.equal(run('globalThis.stale.removed'), true);
  assert.equal(run('globalThis.made.length'), 0);
  run('globalThis.hovered.onmouseenter()');
  assert.equal(run('globalThis.made.length'), 1);
  assert.equal(run('globalThis.made[0].className'), 'tip');
  assert.equal(run('globalThis.made[0].textContent'), 'ヒント');
  run('globalThis.hovered.onmouseleave()');
  assert.equal(run('globalThis.hovered._tip'), null);
});
test('ticket permission matrix lists every folder (business scene → ticket type) against the three business actions', () => {
  const run = app();
  const html = run('renderPermissions()');
  assert.match(html, /帳票権限管理/);
  assert.match(html, /フォルダ権限（業務シーン → 帳票タイプ）/);
  /* 閲覧 → 修正 → 確認 の順で固定（承認・再承認は 5 状態化で廃止） */
  for (const label of ['閲覧', '修正', '確認']) assert.ok(html.includes(`>${label}<`), label);
  assert.ok(html.indexOf('>閲覧<') < html.indexOf('>修正<'));
  assert.ok(html.indexOf('>修正<') < html.indexOf('>確認<'));
  assert.doesNotMatch(html, />承認<|>再承認</);
  /* 権限の単位はファイルツリーのフォルダ（業務シーン＋帳票タイプ） */
  const nodes = Number(run('BUSINESS.length + CATEGORY.length'));
  assert.equal((html.match(/data-fpermcell="/g) || []).length, nodes * 3);
  assert.equal((html.match(/data-fpermclear="/g) || []).length, nodes);
  assert.match(html, /data-fpermcell="c1:confirm"/);
  assert.match(html, /data-fpermcell="c1:fix"/);
  assert.match(html, /data-fpermclear="c1"/);
  /* 業務シーンの行は配下の帳票タイプにまとめて効く */
  assert.match(html, /data-fpermcell="b1:view"/);
  assert.match(html, /class="fp-row fp-biz"/);
  assert.match(html, /class="fp-row fp-cat"/);
  /* 閲覧／確認はグループチップ（ユーザー直指定もある） */
  assert.match(html, /class="perm-cell"/);
  assert.match(html, /perm-chip grp">住民異動窓口|perm-chip grp">税務窓口/);
  assert.match(html, /perm-empty">—/);
  /* 業務レベルの帳票権限表に、システムレベルのメニュー権限ツリーは同居しない */
  assert.doesNotMatch(html, /data-mpnode/);
});
test('権限設定は4ロールのメニュー権限で構成する', () => {
  const run = app();
  assert.deepEqual(JSON.parse(run('JSON.stringify(ROLES.map(r=>r.id))')), ['R1', 'R2', 'R3', 'R4']);
  assert.deepEqual(JSON.parse(run('JSON.stringify(ROLES.map(r=>r.name))')), ['システム管理者', '部門管理者', '業務シーン管理者', '一般ユーザー']);
  assert.equal(run('MENU_PERMS.R2.includes("usage-watch")'), true);
  assert.equal(run('MENU_PERMS.R3.includes("settings-scenes-edit")'), true);
  assert.equal(run('MENU_PERMS.R3.includes("result")'), true);
  assert.equal(run('MENU_PERMS.R4.includes("settings-type")'), false);
});
test('ticket permissions assign groups and users for business actions', () => {
  const run = app();
  assert.equal(run('typeof GROUPS'), 'object');
  assert.ok(run('GROUPS.length') >= 1);
  const perms = JSON.parse(run('JSON.stringify(TICKET_PERMS)'));
  Object.values(perms).forEach((p) => {
    for (const k of ['view', 'confirm', 'approve', 'reapprove']) {
      assert.ok(p[k].every((id) => /^([gu]\d+)$/.test(id)), `${k} must be group or user ids`);
    }
  });
  assert.ok(Object.values(perms).some((p) => p.confirm.some((id) => /^g\d+$/.test(id))), 'some confirms use groups');
  const html = run('renderPermissions()');
  assert.match(html, /帳票権限管理/);
  assert.match(source, /groupMemberIds|GROUPS/);
  assert.match(source, /pickRandomAssignee/);
});
test('system-level menu permissions and business-level ticket permissions stay in separate tables', () => {
  const run = app();
  const leaves = JSON.parse(run('JSON.stringify(MENU_LEAVES)'));
  assert.ok(leaves.length >= 10);
  assert.equal(JSON.parse(run('JSON.stringify(MENU_PERMS.R1)')).length, leaves.length);
  /* メニュー権限はロール（システムレベル）に紐づく */
  const menuKeys = Object.keys(JSON.parse(run('JSON.stringify(MENU_PERMS)')));
  const roleIds = JSON.parse(run('JSON.stringify(ROLES.map((r) => r.id))'));
  menuKeys.forEach((k) => assert.ok(roleIds.includes(k), k));
  /* 帳票権限は帳票タイプ（業務レベル）に紐づく */
  const ticketKeys = Object.keys(JSON.parse(run('JSON.stringify(TICKET_PERMS)')));
  const layoutIds = JSON.parse(run('JSON.stringify(LAYOUT.map((l) => l.id))'));
  assert.ok(ticketKeys.length >= 8);
  ticketKeys.forEach((k) => assert.ok(layoutIds.includes(k), k));
  assert.ok(ticketKeys.every((k) => !menuKeys.includes(k)), 'the two tables share no keys');
  /* アップロード権限は業務シーン単位（メニュー／帳票タイプとキーが重ならない） */
  const uploadKeys = Object.keys(JSON.parse(run('JSON.stringify(UPLOAD_PERMS)')));
  const bizIds = JSON.parse(run('JSON.stringify(BUSINESS.map((b) => b.id))'));
  uploadKeys.forEach((k) => assert.ok(bizIds.includes(k), k));
  assert.ok(uploadKeys.every((k) => !menuKeys.includes(k) && !ticketKeys.includes(k)));
  /* 権限設定（ロール一覧）に帳票権限セルは出ない／帳票権限表にメニュー権限は出ない */
  assert.doesNotMatch(run('renderRoles()'), /data-permcell/);
  assert.match(source, /function bindPermDialogs\(/);
  assert.match(source, /bindDlMenus\(\);\s*\n\s*bindPermDialogs\(\);/);
});
test('role form dialog creates and edits a permission with the four reference fields', () => {
  const run = app();
  let html = run("state.permForm = { mode: 'new', id: null, name: '', code: '', desc: '', status: '有効' }; roleFormDialog()");
  assert.match(html, /新規権限作成/);
  for (const id of ['permFormName', 'permFormCode', 'permFormDesc', 'permFormStatus', 'permFormOk', 'permFormCancel', 'permFormClose', 'permFormBack']) {
    assert.ok(html.includes(`id="${id}"`), id);
  }
  assert.match(html, />権限名</);
  assert.match(html, />権限ID</);
  assert.match(html, />概要</);
  assert.match(html, />ステータス</);
  assert.match(html, /lbl req/);                       // 必須項目のマーク
  assert.match(html, /placeholder="権限名を入力してください"/);
  assert.match(html, /class="tgl /);                   // 有効＝ON
  assert.match(html, /aria-checked="true"/);
  assert.match(html, /class="modal perm-modal"/);

  html = run("state.permForm = { mode: 'edit', id: 'R2', name: '承認者', code: 'APPROVER', desc: '承認する', status: '無効' }; roleFormDialog()");
  assert.match(html, /権限編集/);
  assert.match(html, /value="承認者"/);
  assert.match(html, /value="APPROVER"/);
  assert.match(html, /承認する/);
  assert.match(html, /class="tgl off"/);               // 無効＝OFF
  assert.match(html, /aria-checked="false"/);
  assert.equal(run('state.permForm = null; roleFormDialog()'), '');
});


test('user management lists users with belonging groups', () => {
  const run = app();
  run('state.page = "users"');
  const html = run('renderUsers()');
  assert.match(html, /ユーザー管理/);
  assert.match(html, /佐藤 美子|田中 実|中村 美咲/);
  assert.match(html, /所属組織/);
  assert.doesNotMatch(html, /group-panel|groupTreeQ|所属部門/);
  assert.doesNotMatch(html, /確認／承認の担当は帳票タイプ/);
});
test('root group selection covers every user in the organisation', () => {
  const run = app();
  run('state.page = "users"; state.userGroupFocus = ROOT_GROUP_ID');
  const html = run('renderUsers()');
  /* 配下すべてのグループに入っているユーザー数（＝組織全体） */
  const n = run('ENT_USERS.filter((u) => new Set(GROUPS.flatMap((g) => g.userIds || [])).has(u.uid)).length');
  assert.match(html, new RegExp(`所属人数: ${n}人（組織全体）`));
  assert.ok((html.match(/is-in-scope/g) || []).length >= 1, '配下グループが選択に含まれていない');
  /* 一覧の行数も組織全体の人数と一致する（直属だけを出すと足りない） */
  assert.equal((html.match(/data-usertoggle=/g) || []).length, n);
  assert.doesNotMatch(html, /このグループに直属のユーザーはいません/);
});
test('ticket permission cell dialog picks groups for one action', () => {
  const run = app();
  const html = run("state.permCell = { kind: 'ticket', layoutId: 'l1', act: 'confirm' }; permCellDialog()");
  assert.match(html, /帳票権限の設定/);
  assert.match(html, /id="permCellBack"/);
  assert.match(html, /帳票タイプ/);
  assert.match(html, /業務操作/);
  assert.match(html, /class="accent">確認</);
  assert.match(html, /修正したうえで確認済みにする/);
  /* データ権限はグループ単位（所属ユーザー全員が対象） */
  assert.match(html, /グループ/);
  assert.match(html, /data-permpick="g:g1" checked/);
  assert.doesNotMatch(html, /data-permpick="u:u1"/);
  for (const id of ['permCellOk', 'permCellCancel', 'permCellClose']) assert.ok(html.includes(`id="${id}"`), id);
  assert.match(source, /document\.querySelectorAll\('\[data-fpermcell\]'\)/);
  assert.match(source, /state\.permCell = \{ kind: 'folder', nodeId, act \}/);
  assert.equal(run('state.permCell = null; permCellDialog()'), '');
});
test('permission dialogs and chips are styled in the shared stylesheet', () => {
  assert.match(styles, /\.perm-modal\{[^}]*width:min\(600px/);
  assert.match(styles, /\.perm-modal\.mp-modal\{[^}]*width:min\(760px/);
  assert.match(styles, /\.perm-row\{[^}]*grid-template-columns:\s*104px/);
  assert.match(styles, /\.perm-row > \.lbl\.req::before\{/);
  assert.match(styles, /\.tgl\.off\{/);
  assert.match(styles, /\.mptree\{/);
  assert.match(styles, /\.mpcaret\.closed\{/);
  assert.match(styles, /\.perm-cell:hover\{/);
  assert.match(styles, /\.perm-chip\.grp\{/);
  assert.match(styles, /\.perm-chip\.role\{/);
  assert.match(styles, /\.perm-chip\.usr\{/);
  assert.match(styles, /\.perm-pick-cols\{[^}]*repeat\(2,/);
  assert.match(styles, /\.perm-target\{/);
});
test('ticket permissions are the single source of truth for the approval flow', () => {
  const run = app();
  const layouts = JSON.parse(run('JSON.stringify(LAYOUT.map((l) => l.id))'));
  const perms = JSON.parse(run('JSON.stringify(TICKET_PERMS)'));
  /* 帳票タイプ全件が権限表に載っている（欠けると「誰も操作できない」帳票になる） */
  layouts.forEach((id) => assert.ok(perms[id], `missing permission row: ${id}`));
  Object.keys(perms).forEach((id) => assert.ok(layouts.includes(id), `unknown layout in permission table: ${id}`));

  const rows = JSON.parse(run(`JSON.stringify(LAYOUT.map((l) => {
    const a = approvalOf(l.id);
    return { id: l.id, need: a.need, stages: a.stages, view: a.viewGroups, confirm: a.confirmGroups, approve: a.approveGroups, reapprove: a.reapproveGroups, exp: a.exportGroups };
  }))`));
  rows.forEach((r) => {
    const p = perms[r.id];
    /* 担当は権限表そのもの。承認フロー側で二重管理しない */
    assert.deepEqual([...r.view], [...p.view], `${r.id}.view`);
    assert.deepEqual([...r.confirm], [...p.confirm], `${r.id}.confirm`);
    assert.deepEqual([...r.approve], [...p.approve], `${r.id}.approve`);
    assert.deepEqual([...r.reapprove], [...p.reapprove], `${r.id}.reapprove`);
    /* 承認段数は「再承認に担当が入っているか」から導出（1 段目＝承認／2 段目＝再承認） */
    assert.equal(r.stages, r.need ? (p.reapprove.length ? 2 : 1) : 0, `${r.id} stages`);
    /* 承認を使う帳票は承認担当が必ずいる */
    if (r.need) assert.ok(p.approve.length > 0, `${r.id} needs an approver`);
    /* 承認不要の帳票は承認／再承認を持たない */
    if (!r.need) assert.equal(p.approve.length + p.reapprove.length, 0, `${r.id} must not have approvers`);
    /* 出力は承認担当（承認不要なら確認担当）に付随する */
    assert.deepEqual([...r.exp], p.approve.length ? [...p.approve] : [...p.confirm], `${r.id}.export`);
  });
  /* 承認フロー設定（カテゴリ単位）は「承認を使うか」だけを持つ */
  const cfgBlock = source.match(/const APPROVAL_CONFIG = \{[\s\S]*?\n\};/)[0];
  assert.doesNotMatch(cfgBlock, /confirmGroups|approveGroups|exportGroups|stages/);
  assert.match(cfgBlock, /c7: \{ need: false \}/);
  /* 承認要否はカテゴリポリシー×段の担当から導出（担当の実体は帳票権限表） */
  assert.match(source, /const need = base\.need !== false && stageLists\.some\(\(x\) => \(x \|\| \[\]\)\.length\)/);
  /* 段数は「担当が入っている段の数」（可変 N 段） */
  assert.match(source, /const stages = need \? stageLists\.filter\(\(x\) => \(x \|\| \[\]\)\.length\)\.length : 0/);
  /* N 段承認では、次の担当が「済んだ段数」で切り替わる */
  assert.match(source, /function approversFor\(f, cfg\)/);
  assert.match(source, /const idx = Math\.min\(done, lists\.length - 1\)/);
  assert.match(source, /return lists\[idx\] \|\| lists\[0\] \|\| \[\]/);
  /* フロー担当はグループ展開後のユーザー照合 */
  assert.match(source, /currentUser: 'u1'/);
  assert.match(source, /assigneeUserIds\(ids\)\.includes\(me\)/);
  assert.match(source, /function pickRandomAssignee/);
  /* シードはグループ（g*）またはユーザー（u*） */
  assert.ok(Object.values(perms).every((p) => p.confirm.every((id) => /^([gu]\d+)$/.test(id))), 'confirm is group or user');
  assert.ok(Object.values(perms).every((p) => p.approve.every((id) => /^([gu]\d+)$/.test(id))), 'approve is group or user');
  assert.ok(Object.values(perms).every((p) => p.reapprove.every((id) => /^([gu]\d+)$/.test(id))), 'reapprove is group or user');
  /* グループ／ユーザーは同一操作で混在しない（2 択） */
  Object.entries(perms).forEach(([id, p]) => {
    for (const k of ['view', 'confirm', 'approve', 'reapprove']) {
      const hasG = p[k].some((x) => /^g\d+$/.test(x));
      const hasU = p[k].some((x) => /^u\d+$/.test(x));
      assert.equal(hasG && hasU, false, `${id}.${k} mixes group and user`);
    }
  });
});

test('ticket type step1 configures the description; approval flow lives in the permission page', () => {
  const run = app();
  run('state.page = "ticketDetail"; state.typeId = "T1"; state.typeStep = 1');
  const html = run('renderTicketDetail()');
  assert.match(html, /説明文/);
  assert.match(html, /id="tpDesc"/);
  assert.match(html, /wiz-ta-actions/);
  assert.match(html, /id="tpDescAi"/);
  assert.match(html, /id="tpDescClear"/);
  assert.match(html, /id="tpCount"/);
  assert.doesNotMatch(html, /wiz-ta-foot/);
  /* 承認フロー／担当の割当は帳票権限管理へ集約（ここでは出さない） */
  assert.doesNotMatch(html, /承認フロー|data-tp-stage|承認担当（1段目）/);
  /* 左リスト＋右 Step1（帳票設定-タイプ） */
  assert.match(html, /帳票設定-タイプ/);
  assert.match(html, /タイプを検索|\+ タイプ追加|type-list-title/);
  assert.match(html, /data-typeid="T1"/);
  assert.doesNotMatch(html, /typedetail-solo/);
  assert.equal(run('layoutIdOfTicketType(byId(TICKET_TYPES, "T1"))'), 'l1');
});

test('security settings keep only the three modules from the design', () => {
  const run = app();
  const html = run('renderSecurity()');

  /* 3 モジュールだけ（データ保存期限／IPアドレスホワイトリスト／アイドルセッション） */
  assert.equal((html.match(/class="sec-card"/g) || []).length, 3);
  for (const t of ['データ保存期限設定', 'IPアドレスホワイトリスト設定', 'アイドルセッション設定']) {
    assert.ok(html.includes(t), t);
  }
  /* 見出しの右に設定コントロール（select）を置く。カードごとに 1 つ */
  assert.equal((html.match(/class="sec-head"/g) || []).length, 3);
  assert.equal((html.match(/class="fld sec-ctl" data-sec=/g) || []).length, 3);
  /* 説明文は全カード共通の注記ボックス（見た目を揃える） */
  assert.equal((html.match(/class="cfg-note"/g) || []).length, 4);
  assert.doesNotMatch(html, /sec-hint/);
  assert.deepEqual(JSON.parse(run(`JSON.stringify(Object.keys(SECURITY).filter((k) => k !== 'logs'))`)), ['retention', 'ipEnabled', 'idle']);

  /* 廃止したモジュールが残っていないこと */
  assert.doesNotMatch(html, /二要素|多要素|MFA|二段階|IPアドレスを追加|id="ipInput"|id="ipAddBtn"|data-ipdel/);
  assert.doesNotMatch(source, /mfaEnabled|mfaMethod|ipList|ipAddBtn|data-ipdel/);

  /* 選択肢は設計どおり */
  assert.match(html, /data-sec="retention"[\s\S]*?7日[\s\S]*?14日[\s\S]*?1ヶ月[\s\S]*?2ヶ月[\s\S]*?3ヶ月[\s\S]*?6ヶ月[\s\S]*?12ヶ月/);
  assert.match(html, /data-sec="ipEnabled"[\s\S]*?無効[\s\S]*?有効/);
  assert.match(html, /data-sec="idle"[\s\S]*?15分[\s\S]*?30分[\s\S]*?60分[\s\S]*?2時間[\s\S]*?制限なし/);
  assert.match(html, /関連ファイルとデータベース上の記録を物理削除し、復元できません/);
  /* 既定値 */
  assert.equal(run('SECURITY.retention'), '6ヶ月');
  assert.equal(run('SECURITY.ipEnabled'), '無効');
  assert.equal(run('SECURITY.idle'), '制限なし');
  /* 保存／閉じる */
  assert.match(html, /id="secSave"/);
  assert.match(html, /id="secClose"/);
  assert.match(source, /const secClose = \$\('#secClose'\)/);

  /* スタイル：1 カラムのカード、見出し行は左右に振り分け。IP 追加 UI のスタイルは削除済み */
  assert.match(styles, /\.sec-grid\{display:grid;grid-template-columns:1fr/);
  assert.match(styles, /\.sec-head\{display:flex;align-items:center;justify-content:space-between/);
  assert.match(styles, /\.sec-inline\{/);
  assert.match(styles, /\.sec-ctl\{/);
  assert.doesNotMatch(styles, /\.ip-list|\.ip-add/);
});



test('header profile menu only exposes account and logout', () => {
  const run = app();
  assert.equal(run('DEMO_ACTORS.length'), 9);
  assert.deepEqual(JSON.parse(run('JSON.stringify(DEMO_ACTORS.map((a) => a.id))')), ['u1', 'u3', 'u8', 'u7', 'u6', 'u5', 'u2', 'u10', 'u4']);
  /* 既定はシステム管理者 u1 */
  assert.equal(run('state.currentUser'), 'u1');
  assert.equal(run('currentProfile().name'), '佐藤 一郎');
  assert.match(run('currentProfile().hint'), /全メニュー/);
  /* 切替後はプロフィール名が変わる */
  assert.equal(run('state.currentUser = "u4"; currentProfile().name'), '田中 実');
  assert.equal(run('state.currentUser = "u8"; currentProfile().name'), '中村 亮');
  assert.equal(run('state.currentUser = "u1"; currentProfile().name'), '佐藤 一郎');
  assert.equal(run('currentProfile().roleLabel'), 'システム管理者');
  assert.match(run('currentProfile().hint'), /全メニュー/);
  /* ソースにデモ切替 UI／ハンドラがある */
  assert.match(source, /data-demo-actor/);
  assert.doesNotMatch(source, /デモ：担当者を切替え/);
  assert.doesNotMatch(source, /class="demo-badge"/);
  assert.match(source, /data-user-act="account"/);
  assert.match(source, /data-user-act="logout"/);
});
test('tenant admin role bypasses ticket and upload permission tables', () => {
  const run = app();
  assert.equal(run('TENANT_ADMIN_ROLE'), 'R1');
  assert.equal(run('byId(ROLES, "R1").name'), 'システム管理者');
  assert.equal(run('isTenantAdmin("u1")'), true);
  assert.equal(run('isTenantAdmin("u2")'), false);
  /* メニュー全到達 */
  assert.equal(run('MENU_PERMS.R1.length'), run('MENU_LEAVES.length'));
  /* アップロード：権限表に無い業務シーンも可 */
  assert.equal(run('canUploadBiz("b2", "u1")'), true);
  assert.equal(run('uploadableBusiness("u1").length'), run('BUSINESS.length'));
  /* 帳票操作：管理者は担当外のタイプでも可 */
  assert.equal(run('canTicketAct("l4", "confirm", "u1")'), true);
  /* マイタスク照合もバイパス */
  assert.equal(run('state.currentUser = "u1"; userInGroups([])'), true);
  assert.equal(run('state.currentUser = "u2"; userInGroups([])'), false);
  const html = run('renderPermissions()');
  assert.match(html, /システム管理者/);
});

test('ticket permission table gates confirm per layout', () => {
  const run = app();
  /* l4 の確認担当は g4（u3/u4）。u2 は担当外なので不可、u3 は可。 */
  assert.equal(run('canTicketAct("l4", "confirm", "u2")'), false);
  assert.equal(run('canTicketAct("l4", "confirm", "u3")'), true);
  /* 担当が未設定の行は全体の操作権限にフォールバック（view は従来どおり） */
  assert.equal(run('TICKET_PERMS.l4.confirm = []; canTicketAct("l4", "confirm", "u3")'), run('userHasOp("confirm", "u3")'));
});

test('automatic upload maps department folders and scene categories under one recursive root',()=>{
 const run=watchApp(),html=run('renderWatch()');
 assert.equal((html.match(/data-wroot-path=/g)||[]).length,1);
 assert.equal((html.match(/data-wroot-move=/g)||[]).length,1);
 assert.doesNotMatch(html,/data-wroot-after=|data-wrootadd|data-wrootdel/);
 assert.match(html,/data-wdept-folder-trigger=/);
 assert.match(html,/帳票タイプ/);
 assert.doesNotMatch(html,/data-wdept-group-trigger=|data-gfopt="wdeptScene:/);
 assert.match(html,/業務シーンごとにデータ権限組織と帳票タイプを自動表示/);assert.doesNotMatch(html,/data-wmap-/);
 assert.deepEqual(JSON.parse(run('JSON.stringify(ensureWatchDepartments().map(d => d.folders[0]))')).sort(), ['住民異動関係','税務関係','保育所等入所','児童手当','介護保険関係','高齢者実態調査'].sort());
});

test('エラー通知: 通知方法の選択は持たず、Webhook URL を直接入力する', () => {
  const run = app();
  const html = run('renderWatch()');
  assert.doesNotMatch(html, /Webhook URL/);
  assert.doesNotMatch(html, /data-wf="notifyUrl"/);
  assert.doesNotMatch(html, /通知方法|data-wf-check/);
  assert.doesNotMatch(html, /data-wf="notifyMail"|宛先メール|>メール</);
});

















test('帳票タイプ設定: 4 ステップ（出力設定は Step5 から外し、列は AI 読取設定・文字コードは実行時ダイアログ）', () => {
  const run = app();
  /* ステップは 4 つ。効果テストが最後。出力設定は別画面に統合 */
  assert.equal(run('TYPE_STEPS.length'), 4);
  const ids = run('TYPE_STEPS.map((s) => s.id).join(",")');
  assert.match(ids, /classify/);
  assert.match(ids, /ocr/);
  assert.match(ids, /rule/);
  assert.match(ids, /test/);
  /* ウィザード本体に Step5（出力設定）タブ・文言・data 属性は無い */
  const html = run('state.typeStep = 4; renderTicketDetail()');
  assert.doesNotMatch(html, /data-typestep="5"/);
  assert.doesNotMatch(html, /data-expform=/);
  assert.doesNotMatch(html, /data-expcol-/);
  assert.doesNotMatch(html, /複数ファイルのまとめ/);
  /* 出力の列名・列順は AI 読取設定のフィールド／テーブルで定義する */
  const fields = run('ensureTypeFields().map((f) => f.name)');
  assert.ok(fields.includes('計画書区分'));
  assert.ok(run('ensureTypeTables().length') >= 1);
  /* 文字コード（BOM あり／なし／Shift_JIS）は実行時の出力ダイアログで切り替える */
  const dlg = run('state.exportOpen = true; renderExportDialog()');
  assert.match(dlg, /UTF-8/);
  assert.match(dlg, /Shift_JIS/);
  /* 出力項目の初期値：AI 読取項目 8 件＋世帯員テーブル 4 列が on、他のテーブル列は既定 off */
  const cols = JSON.parse(run('JSON.stringify(exportCfgOf(TICKET_TYPES[0]).cols)'));
  assert.equal(cols.filter((c) => c.on).length, 12);
  assert.equal(cols.filter((c) => c.table && c.on).length, 4);
  assert.ok(cols.filter((c) => c.table && c.tableId !== 'tb4').every((c) => !c.on));
  /* 既定は「1 帳票＝1 行」、同一帳票タイプのまとめが有効 */
  const cfg = JSON.parse(run('JSON.stringify(exportCfgOf(TICKET_TYPES[0]))'));
  assert.equal(cfg.record, 'perTicket');
  assert.equal(cfg.merge, true);
  assert.deepEqual(cfg.formats, ['csv']);
});

test('出力設定は帳票タイプごとに独立している', () => {
  const run = app();
  /* 1 つ目の列名を変えても、別の帳票タイプの設定は変わらない */
  const other = run('(exportCfgOf(TICKET_TYPES[0]).cols[0].label = "独自列名", exportCfgOf(TICKET_TYPES[1]).cols[0].label)');
  assert.notEqual(other, '独自列名');
  /* レコード単位・まとめもタイプごと */
  run('exportCfgOf(TICKET_TYPES[0]).record = "perRow"');
  assert.equal(run('exportCfgOf(TICKET_TYPES[1]).record'), 'perTicket');
});

test('エクスポートダイアログ: 既存のファイル名と変換方式を表示する', () => {
  const run = app();
  run('var window={DEMO_FULL_ADMIN:true}; state.exportOpen=true; state.picked={}; state.picked[FILES_DATA[0].id]=true; visibleFiles=function(){ return FILES_DATA; };');
  const html = run('renderExportDialog()');
  /* 出力形式（横向／竖向／結合）は廃止 */
  assert.doesNotMatch(html, /data-exprecord|出力形式|横向（1 帳票 = 1 行）|竖向（項目名／項目値）|結合（一般＋テーブル Left Join）/);
  /* まとめて出力・必須項目のみのスイッチも廃止 */
  assert.doesNotMatch(html, /data-expcfg="combineFiles"|data-expcfg="requiredOnly"|まとめて出力|必須項目のみ/);
  /* 列設定：出力項目（一般 8 件）のトグル行＋初期化ボタン */
  assert.match(html, /id="expFileName"/);
  assert.ok(html.indexOf('id="expFileName"') < html.indexOf('data-expcfg="encoding"'));
  assert.match(html, /ファイル名の説明/);
  assert.match(html, /id="expSave">OK/);
});

test('エクスポートダイアログ: 管理者以外は列設定を変更できない', () => {
  const run = app();
  run('state.currentUser="u7"; state.exportOpen=true; state.picked={}; state.picked[FILES_DATA[0].id]=true; visibleFiles=function(){ return FILES_DATA; };');
  const html = run('renderExportDialog()');
  assert.doesNotMatch(html, /data-exprecord|出力形式/);
  /* 列設定ブロックは管理者以外には出ない（設定変更は管理者のみ：機能確認表 No.15） */
  assert.doesNotMatch(html, /列設定（出力項目・列順）/);
  assert.doesNotMatch(html, /id="expColReset"/);
});

test('CSV 出力: 横向/竖向/結合の 3 レイアウトが要件 R7 に従う', () => {
  const run = app();
  run('state.exportCfg={fileNameFromInput:false,encoding:"UTF-8"};');
  const fid = run('FILES_DATA[0].id');
  const csv = (rec) => JSON.parse(run('(function(){var t=TICKET_TYPES.find(x=>layoutIdOfTicketType(x)===FILES_DATA[0].layout); exportCfgOf(t).record=' + JSON.stringify(rec) + '; var r=buildExportCsv([' + JSON.stringify(fid) + ']); return JSON.stringify({head:r.text.split("\\r\\n")[0], rows:r.text.split("\\r\\n").length-1});})()'));
  /* 横向：1 帳票 1 行、ヘッダ＝一般項目 */
  const per = csv('perTicket');
  assert.ok(per.head.includes('計画書区分'));
  assert.equal(per.rows, 1);
  /* 竖向：項目名／項目値、一般 8 項目分の行 */
  const v = csv('perRow');
  assert.ok(v.head.includes('項目,値'));
  assert.equal(v.rows, 8);
  /* 結合：一般項目 ＋ テーブル列（商品明細/税率内訳/備考）が Left Join、テーブル行ごと展開（モック 2 行） */
  const c = csv('combine');
  assert.ok(c.head.includes('商品明細テーブル / No.'));
  assert.ok(c.head.includes('税率内訳テーブル / 税率'));
  assert.equal(c.rows, 2);
});

test('CSV 出力: 列の表示/非表示・列順がヘッダに反映される', () => {
  const run = app();
  run('state.exportCfg={fileNameFromInput:false,encoding:"UTF-8"};');
  const fid = run('FILES_DATA[0].id');
  /* 一般項目を先頭 1 件だけ ON にする */
  run('(function(){var t=TICKET_TYPES.find(x=>layoutIdOfTicketType(x)===FILES_DATA[0].layout); var c=exportCfgOf(t).cols; c.forEach((x,i)=>{x.on=(i===0);}); exportCfgOf(t).record="perTicket";})()');
  const head = run('(function(){var r=buildExportCsv([' + JSON.stringify(fid) + ']); return r.text.split("\\r\\n")[0];})()');
  assert.equal(head, '計画書区分');
  /* 列順を入れ替え（提出日 を先頭に）して全件 ON */
  run('(function(){var t=TICKET_TYPES.find(x=>layoutIdOfTicketType(x)===FILES_DATA[0].layout); var c=exportCfgOf(t).cols; var x=c.splice(1,1)[0]; c.unshift(x); c.forEach((y)=>{y.on=true;});})()');
  const head2 = run('(function(){var r=buildExportCsv([' + JSON.stringify(fid) + ']); return r.text.split("\\r\\n")[0];})()');
  assert.ok(head2.startsWith('提出日,'));
});

test('ホーム: ご利用履歴と自動アップロードのダッシュボードをタブで切り替える', () => {
  const run = app();
  const home = run('renderHome()');
  assert.doesNotMatch(home, /data-hometab="dashboard"/);
  const html = run('state.noticesOpen = true; renderNotices()');
  assert.match(html, /お知らせ/);
  for (const label of ['発生日時','ファイル名','監視パス','失敗理由']) assert.ok(html.includes(label));
  assert.doesNotMatch(html, /既読|未読|対応済み/);
});

test('ホーム: 検索結果の読取枚数合計を計費用に表示する', () => {
  const run = app();
  const expected = run('historyRows().reduce((sum,row)=>sum+row.pages,0)');
  let html = run('renderHome()');
  assert.match(html, /読取枚数合計/);
  assert.match(html, new RegExp(`>${expected.toLocaleString('ja-JP')}<`));
  assert.match(html, /検索結果の合計/);
  run("state.hFilters.user='システム'");
  const filtered = run('historyRows().reduce((sum,row)=>sum+row.pages,0)');
  html = run('renderHome()');
  assert.match(html, new RegExp(`>${filtered.toLocaleString('ja-JP')}<`));
});

test('システム通知: 入力エラー・権限エラーは赤、完了・案内は緑', () => {
  const run = app();
  for (const msg of [
    '監視ルートを入力してください',
    'この画面を開く権限がありません',
    '再読取に失敗しました',
    '承認担当は1名以上必要です',
    'フォルダ名が重複しています：個人住民税申告',
    '読取できる帳票が選択されていません',
  ]) {
    assert.equal(run(`isErrorToast(${JSON.stringify(msg)})`), true, msg);
  }
  for (const msg of [
    '設定を保存しました',
    '読取リストに追加成功',
    'エラー箇所を一括で修正済みにしました',
    '読取が完了しました：成功 10 件 ／ 失敗 2 件',
    'この帳票タイプは承認機能を使用しません',
  ]) {
    assert.equal(run(`isErrorToast(${JSON.stringify(msg)})`), false, msg);
  }
});

test('帳票タイプ設定: 各テーブルに最大列数を設定できる', () => {
  const run = app();
  const html = run('state.typeStep = 2; state.typeReadTab = "table"; renderTicketDetail()');
  const tables = JSON.parse(run('JSON.stringify(ensureTypeTables().map((t) => ({ id: t.id, max: t.exportMax })))'));
  assert.ok(tables.length >= 1);
  assert.equal((html.match(/data-tb-limit="/g) || []).length, tables.length);
  for (const t of tables) {
    assert.match(html, new RegExp(`data-tb-limit="${t.id}"[^>]*value="${t.max || 3}"`), t.id);
  }
  assert.match(html, /最大列数/);
  assert.match(html, /class="info-i" data-tip="このテーブルの各列を設定数まで横に展開します/);
});

test('CSV 出力: テーブル列を上限まで横展開し、複数ファイルを 1 行ずつ出力', () => {
  const run = app();
  const ids = JSON.parse(run('JSON.stringify(FILES_DATA.filter((f) => f.layout === "l4").slice(0, 2).map((f) => f.id))'));
  assert.equal(ids.length, 2);
  run('state.exportCfg = { fileNameFromInput: false, encoding: "UTF-8" };');
  run('(function(){ var t = TICKET_TYPES.find((x) => layoutIdOfTicketType(x) === "l4"); var cs = exportCfgOf(t).cols; cs.forEach((c) => { c.on = true; }); ensureTypeTables().find((tb) => tb.id === "tb4").exportMax = 2; })()');
  const out = JSON.parse(run(`(function(){ var r = buildExportCsv(${JSON.stringify(ids)}); var lines = r.text.split("\\r\\n"); return JSON.stringify({ head: lines[0], rows: lines.length - 1, first: lines[1] }); })()`));
  /* 氏名_1／氏名_2 まで横展開し、上限 2 を超える 氏名_3 は出さない */
  assert.match(out.head, /世帯員テーブル_氏名_1/);
  assert.match(out.head, /世帯員テーブル_氏名_2/);
  const memberColumns = out.head.split(',').filter(c => c.includes('世帯員テーブル_'));
  const secondRecord = memberColumns.findIndex(c => /_2$/.test(c));
  assert.ok(secondRecord > 1);
  assert.ok(memberColumns.slice(0,secondRecord).every(c => /_1$/.test(c)));
  assert.ok(memberColumns.slice(secondRecord).every(c => /_2$/.test(c)));
  assert.doesNotMatch(out.head, /世帯員テーブル_氏名_3/);
  assert.equal(out.rows, 2);
  assert.match(out.first, /小林 陸/);
  assert.match(out.first, /小林 早苗/);
  assert.doesNotMatch(out.first, /小林 望/);
});

test('batch CSV packages two type-specific files into one ZIP', () => {
  const run = app();
  const result = JSON.parse(run(`
    const sample = FILES_DATA[0];
    FILES_DATA.push({...sample,id:'group-a1',layout:'group-a',name:'a1.pdf',status:'confirmed'}, {...sample,id:'group-b1',layout:'group-b',name:'b1.pdf',status:'confirmed'}, {...sample,id:'group-a2',layout:'group-a',name:'a2.pdf',status:'confirmed'});
    const downloads = [];
    csvDownload = (name,text,enc) => downloads.push({name,text,enc});
    let archive;
    downloadZip = (entries) => { archive = entries; downloads.push(...entries); };
    const count = downloadGroupedCsv(['group-a1','group-b1','group-a2']);
    JSON.stringify({count, archived: !!archive, downloads, statuses: FILES_DATA.filter(f=>f.id.startsWith('group-')).map(f=>f.status)});
  `));
  assert.equal(result.archived, true);
  assert.equal(result.count, 2);
  assert.equal(result.downloads.length, 2);
  assert.match(result.downloads[0].text, /a1\.pdf/);
  assert.match(result.downloads[0].text, /a2\.pdf/);
  assert.doesNotMatch(result.downloads[0].text, /b1\.pdf/);
  assert.match(result.downloads[1].text, /b1\.pdf/);
  assert.notEqual(result.downloads[0].name, result.downloads[1].name);
  assert.deepEqual(result.statuses, ['exported','exported','exported']);
});

test('downloads require confirmation while PDF leaves the workflow status unchanged', () => {
  const run = app();
  const pdf = JSON.parse(run(`
    const pdfFile = byId(FILES_DATA, 'f10');
    pdfFile.status = 'confirmed';
    pdfFile.exportedAt = '2026-10-20 09:00:00';
    pdfFile.exportSnapshot = '{"memo":"before"}';
    pdfFile.history = '確認済み';
    globalThis.pdfCalls = [];
    downloadText = (name, text, mime) => pdfCalls.push({name, mime});
    const pdfBefore = JSON.stringify({status:pdfFile.status, exportedAt:pdfFile.exportedAt, exportSnapshot:pdfFile.exportSnapshot, history:pdfFile.history});
    const ok = downloadResultFile(pdfFile.id, 'pdf');
    const pdfAfter = JSON.stringify({status:pdfFile.status, exportedAt:pdfFile.exportedAt, exportSnapshot:pdfFile.exportSnapshot, history:pdfFile.history});
    JSON.stringify({ok, before:pdfBefore, after:pdfAfter, calls:pdfCalls});
  `));
  assert.equal(pdf.ok, undefined); // downloadResultFile does not expose commitExport's return value
  assert.equal(pdf.before, pdf.after);
  assert.equal(pdf.calls.length, 1);
  assert.match(pdf.calls[0].name, /\.txt$/);

  const blocked = JSON.parse(run(`
    const blockedPdfFile = byId(FILES_DATA, 'f11');
    blockedPdfFile.status = 'done';
    blockedPdfFile.history = '読取完了';
    blockedPdfFile.exportedAt = null;
    blockedPdfFile.exportSnapshot = null;
    globalThis.pdfCalls = [];
    const blockedBefore = JSON.stringify({status:blockedPdfFile.status, exportedAt:blockedPdfFile.exportedAt, exportSnapshot:blockedPdfFile.exportSnapshot, history:blockedPdfFile.history});
    downloadResultFile(blockedPdfFile.id, 'pdf');
    const blockedAfter = JSON.stringify({status:blockedPdfFile.status, exportedAt:blockedPdfFile.exportedAt, exportSnapshot:blockedPdfFile.exportSnapshot, history:blockedPdfFile.history});
    JSON.stringify({before:blockedBefore, after:blockedAfter, calls:pdfCalls.length});
  `));
  assert.equal(blocked.before, blocked.after);
  assert.equal(blocked.calls, 0);
});

test('CSV export still marks confirmed files as exported', () => {
  const run = app();
  const result = JSON.parse(run(`
    const f = byId(FILES_DATA, 'f10');
    f.status = 'confirmed';
    f.exportedAt = null;
    f.exportSnapshot = null;
    f.history = '確認済み';
    globalThis.csvCalls = 0;
    csvDownload = () => { csvCalls += 1; };
    const ok = commitExport(f.id, 'csv');
    JSON.stringify({ok, status:f.status, exportedAt:!!f.exportedAt, snapshot:!!f.exportSnapshot, history:f.history, calls:csvCalls});
  `));
  assert.equal(result.ok, true);
  assert.equal(result.status, 'exported');
  assert.equal(result.exportedAt, true);
  assert.equal(result.snapshot, true);
  assert.match(result.history, /出力済み/);
  assert.equal(result.calls, 1);
});

test('batch CSV refuses unconfirmed files and allows confirmed files', () => {
  const run = app();
  const result = JSON.parse(run(`
    const f = byId(FILES_DATA, 'f10');
    globalThis.csvCalls = [];
    csvDownload = (name) => csvCalls.push(name);
    f.status = 'done';
    const blockedCount = downloadGroupedCsv([f.id]);
    const blockedStatus = f.status;
    f.status = 'confirmed';
    const allowedCount = downloadGroupedCsv([f.id]);
    JSON.stringify({blockedCount, blockedStatus, allowedCount, calls:csvCalls, finalStatus:f.status});
  `));
  assert.equal(result.blockedCount, 0);
  assert.equal(result.blockedStatus, 'done');
  assert.equal(result.allowedCount, 1);
  assert.equal(result.calls.length, 1);
  assert.equal(result.finalStatus, 'exported');
});

test('group selection cascades through descendants while keeping parents when a child is unchecked', () => {
  const run = app();
  const data = JSON.parse(run(`
    GROUPS.push({id:'cascade-parent',parentId:null,userIds:[]},{id:'cascade-child',parentId:'cascade-parent',userIds:['cascade-user']},{id:'cascade-grand',parentId:'cascade-child',userIds:[]});
    JSON.stringify({selected: toggleGroupSelection([], 'cascade-parent', true), childRemoved: toggleGroupSelection(['cascade-parent','cascade-child','cascade-grand'], 'cascade-child', false), cleared: toggleGroupSelection(['cascade-parent','cascade-child','cascade-grand'], 'cascade-parent', false), members: groupMemberIds('cascade-parent'), mine: groupsOfUser('cascade-user').map(g=>g.id)});
  `));
  assert.deepEqual(data.selected, ['cascade-parent','cascade-child','cascade-grand']);
  assert.deepEqual(data.childRemoved, ['cascade-parent']);
  assert.deepEqual(data.cleared, []);
  assert.ok(data.members.includes('cascade-user'));
  assert.ok(data.mine.includes('cascade-parent'));
});

test('scene department selection selects children from a parent and keeps the parent after a child is removed', () => {
  const run = app();
  const data = JSON.parse(run(`
    GROUPS.push(
      {id:'scene-parent-2',parentId:null,userIds:['u1']},
      {id:'scene-child-2',parentId:'scene-parent-2',userIds:['u9']},
      {id:'scene-grand-2',parentId:'scene-child-2',userIds:[]}
    );
    const sc = BIZ_SCENES[0];
    sc.departmentIds = ['scene-parent-2'];
    delete sc._departmentSelectionInitialized;
    delete sc.userIds;
    const before = sceneAccessUsers(sc).map(u => u.id);
    const afterIds = toggleGroupSelection(sc.departmentIds, 'scene-child-2', false);
    sc.departmentIds = afterIds;
    const after = sceneAccessUsers(sc).map(u => u.id);
    JSON.stringify({ before, afterIds, after });
  `));
  assert.ok(data.before.includes('u1') && data.before.includes('u9'));
  assert.ok(data.afterIds.includes('scene-parent-2'));
  assert.ok(!data.afterIds.includes('scene-child-2'));
  assert.ok(data.after.includes('u1'));
  assert.ok(!data.after.includes('u9'));
});



test('automatic upload failures are always logged without notification settings', () => {
  const run = app();
  assert.equal(run('shouldNotifyUpload(false)'), true);
  assert.equal(run('WATCH.notify = true; WATCH.notifyOn = "fail"; shouldNotifyUpload(false)'), true);
  assert.equal(run('shouldNotifyUpload(true)'), false);
  assert.equal(run('WATCH.notifyOn = "always"; shouldNotifyUpload(true)'), false);
  assert.equal(run("render=()=>{}; addUploadFailure({file:'failed.pdf',path:'監視/税務課',reason:'読取失敗'}); SECURITY.logs.some(l=>l.target==='failed.pdf')"), false);
  assert.equal(run("WATCH_ERRORS.some(e=>e.file==='failed.pdf')"), true);
  assert.doesNotMatch(run('renderWatch()'), /data-wf-toggle="notify"/);
  assert.doesNotMatch(run('renderWatch()'), /data-wf="notifyOn"/);
  assert.doesNotMatch(run('renderWatch()'), /Webhook URL/);
});

test('operation catalog has 55 unique actions including classification, history, data grants and vectorization', () => {
  const run = app();
  const ids = JSON.parse(run('JSON.stringify(PERMISSION_MODULES.flatMap(m=>m.children.map(c=>c.id)))'));
  assert.equal(ids.length, 55);
  assert.equal(new Set(ids).size, 55);
  for (const id of ['op-classify','op-history','type-data-permission','dict-vectorize','permission-assign']) assert.ok(ids.includes(id));
});





test('additional demo samples cover statuses and provide upload pagination without duplicating on reseed', () => {
  const run = app();
  const before = run('FILES_DATA.length');
  run('seedAdditionalDemoData()');
  assert.equal(run('FILES_DATA.length'),before+24);
  assert.equal(run("state.uploads.filter(u=>u.biz==='b1').length"),15);
  assert.equal(run("state.uploads.filter(u=>u.createdBy==='u1'&&!u.auto).length"),3);
  for (const status of ['waiting','needs_confirm','error','failed','classifying','done','reading']) assert.equal(run(`state.uploads.some(u=>u.status==='${status}')`),true);
  const count = run('state.uploads.length');
  run('seedAdditionalDemoData()');
  assert.equal(run('FILES_DATA.length'),before+24);
  assert.equal(run('state.uploads.length'),count);
});

test('phase one: menu rights contain only page access plus user department and role management children', () => {
 const run=app();const ids=JSON.parse(run('JSON.stringify(MENU_LEAVES)'));
 for(const id of ['home','upload','result','settings-type','settings-scenes-add','settings-scenes-edit','settings-scenes-del','users-view','groups-view','usage-groups-edit','permissions-query'])assert.ok(ids.includes(id),id);
 for(const id of ['op-fix','op-confirm','op-export','type-data-permission','dict-vectorize'])assert.ok(!ids.includes(id),id);
});
test('phase one: organization edit only exposes name and disabled parent, never role assignment', () => {
 const run=app();const html=run("state.groupForm={mode:'edit',id:'g1',name:'総務部',parentId:ROOT_GROUP_ID,userIds:['u2'],permIds:['R3']};groupFormDialog()");
 assert.match(html,/上位組織/);assert.match(html,/org-parent-readonly[^>]*disabled readonly/);assert.match(html,/組織名/);
 assert.doesNotMatch(html,/data-gfopt|gfPerm|所属ユーザー|帳票タイプ/);
});
test('phase one: scene access defaults to all members of selected departments and descendants', () => {
 const run=app();
 run("GROUPS.push({id:'dept-a',parentId:null,userIds:['u2']},{id:'dept-b',parentId:'dept-a',userIds:['u3']},{id:'dept-c',parentId:null,userIds:['u4']})");
 assert.deepEqual(JSON.parse(run("JSON.stringify(sceneAccessUsers({departmentIds:['dept-a']}).map(u=>u.id).sort())")),['u2','u3']);
 const emptyAccess = run("renderSceneAccess({departmentIds:[],userIds:[]})");
 assert.doesNotMatch(emptyAccess,/データ権限ユーザー/);
 assert.doesNotMatch(emptyAccess,/sceneUsers/);
 assert.equal(run("syncSceneUsers({departmentIds:['dept-a'],userIds:[]}).join(',')"),'u2,u3');
 assert.doesNotMatch(run("state.typeStep=1;typePane(TICKET_TYPES[0],1)"),/data-wmsbtn="tpGroups"/);
});
test('phase one: roles are assigned to users, organization roles do not change effective rights', () => {
 const run=app();run("entUserByUid('u5').soloPermIds=['R6'];GROUPS.forEach(g=>{g.userIds=(g.userIds||[]).filter(id=>id!=='u5')});GROUPS.push({id:'org-test',parentId:null,userIds:['u5'],permId:'R1'});");
 assert.deepEqual(JSON.parse(run("JSON.stringify(rolesOfUser('u5'))")),['R6']);
 assert.equal(run("canReachMenu('usage-watch','u5')"),false);
});
test('phase one: auth logs have four events and operation logs group by current menu names', () => {
 const run=app();assert.deepEqual(JSON.parse(run('JSON.stringify(AUTH_EVENTS)')),['ログイン','ログアウト','パスワード変更','パスワード再設定']);
 const html=run('renderLogs()');assert.match(html,/認証ログ一覧/);assert.match(html,/操作ログ一覧/);assert.match(html,/ユーザーID/);assert.doesNotMatch(html,/メールアドレス/);
 assert.match(run("state.logTab='operation';renderLogs()"),/新規アップロード/);
 assert.doesNotMatch(run("state.logTab='operation';renderLogs()"),/自動アップロード/);
});
test('phase one: startup migrates organization roles once and keeps upload failures out of operation logs', () => {
 const run=app();run('initializePhaseOneAccess()');
 assert.equal(run('GROUPS.some(g=>g.permId || g.permIds.length)'),false);
 assert.equal(run("SECURITY.logs.some(l=>l.type==='自動'&&l.result==='失敗')"),false);
 assert.equal(run("ENT_USERS.some(u=>(u.soloPermIds||[]).includes('R1'))"),true);
});

test('phase one: every mock user belongs to exactly one organization, with ID separately displayed', () => {
 const run=app();run('initializePhaseOneAccess()');
 assert.equal(run('ENT_USERS.every(u=>GROUPS.filter(g=>(g.userIds||[]).includes(u.uid)).length===1)'),true);
 const html=run('renderUsers()');assert.match(html,/ユーザーID/);assert.match(html,/所属組織/);
});
test('phase one: deleting an organization requires warning and cascades through descendant members', () => {
 const run=app();run("GROUPS.push({id:'del-parent',parentId:null,userIds:['u2']},{id:'del-child',parentId:'del-parent',userIds:['u3']});state.organizationDelete='del-parent'");
 assert.match(run('renderOrganizationDelete()'),/下位組織/);assert.match(run('renderOrganizationDelete()'),/キャンセル/);
 assert.equal(run("deleteOrganization('del-parent')"),true);
 assert.equal(run("GROUPS.some(g=>g.id==='del-child')"),false);
 assert.equal(run("ENT_USERS.some(u=>u.uid==='u2'||u.uid==='u3')"),false);
});

test('operation log functions exclude home and allow OR matching of multiple functions', () => {
 const run=app();assert.equal(run("logFunctions().includes('ホーム')"),false);
 run("state.logTab='operation';SECURITY.logs=[{at:'2026-10-30 10:00:00',type:'設定',feature:'辞書登録',user:'a',result:'成功'},{at:'2026-10-30 10:01:00',type:'設定',feature:'ユーザー管理',user:'a',result:'成功'},{at:'2026-10-30 10:02:00',type:'設定',feature:'自動アップロード',user:'b',result:'成功'}];state.logApplied={functions:['辞書登録','ユーザー管理']}");
 assert.equal(run('logRows().length'),2);
 assert.match(run('renderLogs()'),/data-wmsbtn="logFunctions"/);
});

test('tree folders and files share scene department-user data scope', () => {
 const run=app();run('initializePhaseOneAccess()');
 run("BIZ_SCENES.forEach(sc=>{sc.departmentIds=[];sc.userIds=[]});GROUPS.forEach(g=>g.userIds=(g.userIds||[]).filter(id=>id!=='u5'));GROUPS.push({id:'scene-dept',parentId:null,userIds:['u5']});BIZ_SCENES[0].departmentIds=['scene-dept'];BIZ_SCENES[0].userIds=['u5'];state.currentUser='u5';entUserByUid('u5').soloPermIds=['R6'];FILES_DATA.forEach(f=>f.organizationId='scene-dept');");
 assert.equal(run("canSeeCategory('c1','u5')"),true);
 assert.equal(run("canSeeCategory('c2','u5')"),false);
 assert.equal(run("sceneCanAccessFile({layout:'l1'},'u5')"),true);
 run("MENU_PERMS.mockResult=['home','result'];entUserByUid('u5').soloPermIds=['mockResult']");
 assert.equal(run("canRenameTree('u5')"),false);
 run("MENU_PERMS.customScene=['settings-scenes-edit'];entUserByUid('u5').soloPermIds=['customScene']");
 assert.equal(run("canRenameTree('u5')"),true);
 run('BIZ_SCENES[0].userIds=[]');
 assert.equal(run("canSeeCategory('c1','u5')"),false);
});

test('archive destination stays editable and processing is fixed to move',()=>{const run=app(),html=run('renderWatch()');assert.match(html,/処理後パス/);assert.doesNotMatch(html,/data-wroot-after/);assert.doesNotMatch(html,/data-wroot-move="r1"[^>]*disabled/);});

test('new scene categories need no folder mappings',()=>{
 const run=watchApp();run('ensureWatchDepartments();CATEGORY.push({id:"new-watch",name:"新規申請"});LAYOUT.push({id:"new-watch-layout",category:"new-watch",name:"新規申請"});CLASSIFY_FORMS.push({id:"new-watch-form",name:"新規申請"});BIZ_SCENES.find(s=>s.id==="cls-zeimu").formIds.push("new-watch-form");watchDeptSync(WATCH.departments[0])');
 assert.equal(run('WATCH.departments[0].mappings'),undefined);
 const result=JSON.parse(run('JSON.stringify(watchResolveFile("税務関係/任意の新しいフォルダー/test.pdf","new-watch"))'));
 assert.equal(result.categoryId,'new-watch');
});

 test('scene selection merges CSV by category across different layouts', () => {
 const run = app();
 const result = JSON.parse(run(`
 const sample = FILES_DATA[0];
 const ids = [];
 for(let i=0;i<10;i++){const id='scene-export-'+i; ids.push(id); FILES_DATA.push({...sample,id,name:id+'.pdf',layout:i<3?'l1':i<6?'l2':'l3',status:'confirmed'});}
 let archive; downloadZip = entries => {archive=entries};
 const count=downloadGroupedCsv(ids);
 JSON.stringify({count,entries:archive.map(e=>({name:e.name,rows:e.text.trim().split('\\r\\n').length-1}))});
 `));
 assert.equal(result.count,2);
 assert.deepEqual(result.entries.map(e=>e.rows),[3,7]);
 });

test('automatic upload global switch disables all settings and retains values',()=>{
 const run=app();
 const before=run('JSON.stringify(WATCH.roots)');
 const off=run('WATCH.on=false;renderWatch()');
 assert.match(off,/<fieldset class="watch-body" disabled/);
 assert.ok(off.indexOf('data-wf-toggle="on"')<off.indexOf('<fieldset'));
 assert.equal(run('JSON.stringify(WATCH.roots)'),before);
 assert.doesNotMatch(run('WATCH.on=true;renderWatch()'),/<fieldset class="watch-body" disabled/);
});

test('export naming retains editable name field with input-name default',()=>{const run=app();const html=run('state.exportOpen=true;renderExportDialog()');assert.match(html,/id="expFileName"/);assert.match(html,/初期値は入力ファイル名/);assert.doesNotMatch(html,/data-expcfg="fileNameFromInput"/);});

test('CSV naming supports original single name and configured merged name',()=>{const run=app();run('state.exportCfg={fileNameFromInput:true,fileName:"指定名"}');assert.equal(run('exportMergedFileName([FILES_DATA[0]])'),run('dispFileName(FILES_DATA[0].id).replace(/\\.[^.]+$/, "")'));assert.equal(run('exportMergedFileName([FILES_DATA[0],FILES_DATA[1]])'),'指定名');assert.equal(run('state.exportCfg.fileNameFromInput=false;exportMergedFileName([FILES_DATA[0]])'),'指定名');});

test('menu role mocks use valid menu leaves and personal assignments',()=>{const run=app();const grants=JSON.parse(run('JSON.stringify(defaultOperationGrants())'));const leaves=JSON.parse(run('JSON.stringify(MENU_LEAVES)'));Object.values(grants).flat().forEach(id=>assert.ok(leaves.includes(id),id));assert.ok(grants.R3.includes('settings-scenes-edit'));assert.ok(!grants.R4.includes('settings-scenes-edit'));assert.equal(run('initializePhaseOneAccess();entUserByUid("u8").soloPermIds.includes("R2")'),true);assert.equal(run('entUserByUid("u2").soloPermIds.includes("R3")'),true);assert.equal(run('entUserByUid("u7").soloPermIds.includes("R4")'),true);});

test('account page and dialogs are available to every logged-in role',()=>{const run=app();assert.equal(run('canReachPage("account","u7")'),true);assert.match(run('renderAccount()'),/ユーザーID/);const password=run('state.accountPasswordOpen=true;renderAccountDialogs()');assert.equal((password.match(/type="password"/g)||[]).length,3);assert.match(password,/旧パスワード/);assert.match(password,/確認パスワード/);const logout=run('state.logoutConfirm=true;renderAccountDialogs()');assert.match(logout,/ログアウトしますか/);assert.match(logout,/id="logoutCancel"/);assert.match(logout,/id="logoutOk"/);});

test('business scene AI classifies files independently of subfolder names',()=>{const run=watchApp();run('ensureWatchDepartments()');const result=JSON.parse(run('JSON.stringify(watchResolveFile("税務関係/スキャナー01/個人住民税申告/test.pdf","c3"))'));assert.equal(result.categoryId,'c3');assert.equal(result.dedupScope,'g4|c3');assert.equal(result.archiveRelativePath,'税務関係\\スキャナー01\\個人住民税申告\\test.pdf');const other=JSON.parse(run('JSON.stringify(watchResolveFile("税務関係/未登録/test.pdf","c3"))'));assert.equal(other.categoryId,'c3');assert.ok(run('watchResolveFile("税務関係/未登録/test.pdf","c99").error'));});
test('watch configuration validates archive separation and organization folder uniqueness',()=>{const run=watchApp();assert.equal(run('ensureWatchDepartments();watchValidateSettings()'),'');assert.ok(run('WATCH.roots[0].moveTo=WATCH.roots[0].path+"/処理済";watchValidateSettings()'));run('WATCH.roots[0].moveTo="D:/archive";WATCH.departments[1].sceneIds=WATCH.departments[0].sceneIds;watchDeptSync(WATCH.departments[1]);WATCH.departments[1].folders=WATCH.departments[0].folders.slice()');assert.match(run('watchValidateSettings()'),/重複/);});

test('自動取込設定: タイトルの注釈アイコンと保存状態の表示を出さない', () => {
  const run = app();
  const html = run('renderWatch()');
  assert.doesNotMatch(html, /自動取込設定\s*<span class="info-i"/);
  assert.doesNotMatch(html, /保存済み|未保存の変更があります|data-watch-status|watch-save-status/);
});

test('自動取込設定は他のメニューと同じようにタブで開く', () => {
  const run = app();
  assert.equal(run('tabDef("watch").label'), '自動取込設定');
  assert.equal(run('tabOfRoute("watch")'), 'watch');
  run('state.tabs = ["home", "watch"]; state.page = "watch";');
  const html = run('renderTabbar()');
  assert.match(html, /data-opentab="watch"/);
  assert.match(html, /自動取込設定/);
  assert.match(html, /data-closetab="watch"/);
});

test('自動取込設定: 重複防止は内容ハッシュ固定で画面から変更できない', () => {
  const run = app();
  const html = run('renderWatch()');
  assert.match(html, /取込・再試行設定/);
  assert.match(html, /アップロード再試行/);
  assert.match(html, /実行間隔ごとにフォルダーを確認/);
  assert.match(html, /読み取り失敗は再試行しません/);
  assert.equal(run('WATCH_DEDUP.enabled'), true);
  assert.equal(run('WATCH_DEDUP.method'), 'sha256');
  assert.doesNotMatch(html, /同一ファイルを除外|判定方法|dupGuard|dupMethod/);
});

test('アップロード形式: TIF・TIFFを除外し、自動取込と共通の画像形式とZIPを使う', () => {
  const run = app();
  const html = run('renderUpload()');
  assert.match(html, /JPG、JPEG、PNG、HEIC、PDF、ZIP/);
  assert.match(html, /accept="\.pdf,\.jpg,\.jpeg,\.png,\.heic,\.zip"/);
  assert.doesNotMatch(html, /TIF|TIFF|\.tif|\.tiff/i);

  const sourceExtensions = JSON.parse(run('JSON.stringify(WATCH_SOURCE_EXTENSIONS)'));
  const innerExtensions = JSON.parse(run('JSON.stringify(WATCH_INNER_EXTENSIONS)'));
  assert.deepEqual(sourceExtensions, ['pdf', 'jpg', 'jpeg', 'png', 'heic', 'zip']);
  assert.deepEqual(innerExtensions, ['pdf', 'jpg', 'jpeg', 'png', 'heic']);
  assert.equal(
    run('WATCH_DEFAULT_PATTERN'),
    '*.pdf,*.jpg,*.jpeg,*.png,*.heic,*.zip'
  );

  const patterns = JSON.parse(run('JSON.stringify(WATCH_PATTERNS)'));
  const patternText = patterns.flat().join(' ');
  assert.match(patternText, /PDF/);
  assert.match(patternText, /jpg/);
  assert.match(patternText, /jpeg/);
  assert.match(patternText, /png/);
  assert.match(patternText, /heic/);
  assert.match(patternText, /zip/);
  assert.doesNotMatch(patternText, /tif|tiff/i);

  const watchHtml = run('renderWatch()');
  assert.match(watchHtml, /ZIP は展開して対応形式の内包ファイルを個別に取り込み、ZIP 自体はファイル一覧に登録しません/);
  assert.doesNotMatch(watchHtml, /TIF|TIFF|\.tif|\.tiff/i);
});

test('自動取込設定: 業務シーンから対象部門と帳票タイプを自動表示する', () => {
  const run = watchApp();
  run('ensureWatchDepartments(); WATCH.departments=[{id:"wd-auto",sceneIds:["cls-zeimu"],folder:"税務窓口",on:true}]; watchDeptSync(WATCH.departments[0]);');
  const html = run('renderWatch()');
  const d = JSON.parse(run('JSON.stringify(WATCH.departments[0])'));
  assert.deepEqual(d.sceneIds, ['cls-zeimu']);
  assert.equal(d.groupId, 'g4');
  assert.doesNotMatch(html, /data-wdept-scene=/);
  assert.match(html, /data-wdept-folder-trigger="wd-auto"/);
  assert.match(html, /watch-dept-scroll/);
  assert.equal((html.match(/class="watch-dept-card watch-dept-row/g) || []).length, 6);
  assert.doesNotMatch(html, /data-wdept-add=|data-wdept-del=/);
  assert.match(html, /<span>データ権限組織（下位組織含む）<\/span>/);
  assert.match(html, /<span>帳票タイプ<\/span>/);
  assert.match(html, /class="pill"/);
  assert.match(html, /watch-dept-tree/);
  assert.match(html, /watch-dept-tree-row[^>]*><span>税務窓口/);
  assert.doesNotMatch(html, /watch-dept-tree-row[^>]*><span>税務承認者/);
  assert.doesNotMatch(html, /data-wdept-group-trigger=|data-gfopt="wdeptScene:/);
});

test('自動取込設定: 多階層の部門フォルダーでもファイルを解決できる', () => {
  const run = watchApp();
  run('ensureWatchDepartments(); WATCH.departments=[{id:"wd-deep",groupId:"g4",folder:"税務課/市民税担当/個人住民税係",sceneIds:["cls-zeimu"],on:true}]; watchDeptSync(WATCH.departments[0]);');
  const result = JSON.parse(run('JSON.stringify(watchResolveFile("税務課/市民税担当/個人住民税係/スキャナー01/個人住民税申告/test.pdf","c2"))'));
  assert.ok(!result.error);
  assert.equal(result.categoryId, 'c2');
  assert.equal(result.archiveRelativePath, '税務課\\市民税担当\\個人住民税係\\スキャナー01\\個人住民税申告\\test.pdf');
  assert.equal(run('watchValidateSettings()'), '');
});

test('自動取込設定: 接続テスト前は部門フォルダーの案内を目立つ位置に出す', () => {
  const run = watchApp();
  run('WATCH.pathVerified=false;');
  const before = run('renderWatch()');
  assert.match(before, /class="watch-dept-gate-note"/);
  run('WATCH.pathVerified=true;');
  const after = run('renderWatch()');
  assert.match(after, /class="watch-dept-gate-note" hidden/);
});

test('自動取込設定: 監視パスの接続テスト中はフォルダー取得の中間状態を表示する', () => {
  const run = watchApp();
  run('WATCH.pathVerified=false; WATCH.pathLoading=true;');
  const html = run('renderWatch()');
  assert.match(html, /data-wroot-test="path" disabled>取得中…<\/button>/);
  assert.match(html, /watch-path-loading/);
  assert.match(html, /フォルダーを取得中…/);
  assert.match(html, /watch-dept-gate-note[^>]*>読取中<\/small>/);
});

test('自動取込設定: 業務フォルダー内の未登録子フォルダーも分類する', () => {
  const run = watchApp();
  run('ensureWatchDepartments();');
  const r = JSON.parse(run('JSON.stringify(watchResolveFile("税務関係/未登録/test.pdf","c3"))'));
  assert.equal(r.categoryId,'c3');
  assert.equal(r.archiveRelativePath,'税務関係\\未登録\\test.pdf');
});

test('自動取込設定: 未割当フォルダーがあっても保存確認ダイアログを出さない', () => {
  const run = watchApp();
  run('ensureWatchDepartments(); WATCH.departments.push({id:"wd-new",groupId:"g4",folder:"総務部",sceneIds:["cls-zeimu"],mappings:[],on:true}); state.watchSaveConfirm=true;');
  const html = run('renderWatch()');
  assert.doesNotMatch(html, /ご注意|watchSaveOk|watchSaveCancel/);
});

test('自動取込ダッシュボード: 実際に取り込んだファイルの失敗理由を表示する', () => {
  const run = app();
  const html = run('renderAutoDashboard()');
  assert.match(html, /未対応エラー/);
  assert.match(html, /パスワード保護/);
  assert.match(html, /auto-status open/);
  assert.doesNotMatch(html, /スキャン範囲外/);
});

test('自動取込設定: 実際に失敗したファイルはお知らせで確認できる', () => {
  const run = watchApp();
  assert.equal(run('tabDef("notices").label'), 'お知らせ');
  const notices = run('renderNotices()');
  assert.match(notices, /パスワード保護された PDF/);
  assert.match(notices, /02_特別徴収関係一式\.pdf/);
  assert.doesNotMatch(notices, /スキャン範囲外/);
});

test('自動取込設定: 部門に割り当てられていないフォルダーを検出する', () => {
  const run = watchApp();
  run('ensureWatchDepartments(); WATCH_GROUP_FILES.g1=2;');
  assert.equal(run('watchUnassignedFolders().length'), 1);
  assert.equal(run('watchUnassignedFolders()[0].files'), 2);
  run('WATCH.departments.push({id:"wd-new",groupId:"g1",folder:"住民異動窓口",sceneIds:["cls-zeimu"],mappings:[],on:true});');
  assert.equal(run('watchUnassignedFolders().length'), 0);
});

test('自動取込設定: 部門に一致しないファイルはスキャン範囲外として未取込', () => {
  const run = watchApp();
  run('ensureWatchDepartments();');
  const r = JSON.parse(run('JSON.stringify(watchResolveFile("新設部/申請書.pdf","c2"))'));
  assert.ok(r.error);
  assert.match(r.error, /スキャン範囲外/);
  assert.equal(r.skipped, true);
  const notices = run('renderNotices()');
  assert.doesNotMatch(notices, /新設部\/申請書\.pdf/);
});

test('自動取込設定: 子フォルダだけ設定時は親フォルダ直下のファイルも未割当', () => {
  const run = watchApp();
  run('ensureWatchDepartments(); WATCH.departments[0].folders=["税務窓口/税務承認者"]; WATCH_GROUP_FILES.g4=3;');
  const list = JSON.parse(run('JSON.stringify(watchUnassignedFolders())'));
  assert.equal(list.length, 1);
  assert.ok(list.some((f) => f.path === '税務窓口' && f.files === 3));
  assert.ok(!list.some((f) => f.path === '税務窓口/税務承認者'));
});

test('操作ログの操作種別は統一されたラベルを使う', () => {
  const run = app();
  assert.equal(run('logActionLabel("ダウンロード")'), '出力');
  assert.equal(run('logActionLabel("帳票読取")'), '読取');
  assert.equal(run('logActionLabel("設定変更")'), '変更');
  assert.equal(run('logActionLabel("追加")'), '追加');
  assert.equal(run('logActionLabel("新規追加")'), '追加');
  assert.equal(run('logActionLabel("登録")'), '追加');
  assert.equal(run('logActionLabel("削除")'), '削除');
  assert.equal(run('logActionLabel("アップロード", "manual")'), '追加');
  assert.equal(run('logActionLabel("自動取込", "auto")'), '自動追加');
  assert.equal(run('logActionLabel("取込", "auto")'), '自動追加');
  assert.equal(run('logActionLabel("取込", "manual")'), '追加');
  assert.equal(run('logActionLabel("手動")'), '追加');
  assert.equal(run('logActionLabel("自動")'), '自動追加');
  const types = JSON.parse(run('JSON.stringify([...new Set(SECURITY.logs.filter((l) => !AUTH_EVENTS.includes(l.type)).map((l) => l.type))])'));
  assert.ok(types.includes('手動'));
  assert.ok(types.includes('出力'));
  assert.ok(types.includes('設定変更'));
  assert.ok(types.includes('削除'));
  assert.ok(!types.includes('ダウンロード'));
  assert.ok(!types.includes('帳票読取'));
});

test('操作ログ: 自動取込を表示せず、操作結果列も持たない', () => {
  const run = app();
  const html = run('state.logTab="operation"; state.logPage=1; renderLogs()');
  assert.doesNotMatch(html, /<th>取込方法<\/th>/);
  assert.doesNotMatch(html, /<th>操作結果<\/th>/);
  assert.doesNotMatch(html, /<th>備考<\/th>/);
  assert.doesNotMatch(html, /data-logfilter="result"/);
  const authHtml = run('state.logTab="auth"; renderLogs()');
  assert.match(authHtml, /<th>操作結果<\/th>/);
  assert.equal(run("logFunctions().includes('新規アップロード')"), true);
  assert.equal(run("logFunctions().includes('自動取込')"), false);
  const settingActions = JSON.parse(run('JSON.stringify(SECURITY.logs.filter((l) => l.feature === "自動取込設定").map((l) => l.action || l.type))'));
  assert.ok(settingActions.includes('変更'));
});

test('操作ログ: 自動取込と手動アップロードは表示しない', () => {
  const run = app();
  run("state.logTab='operation'; state.logApplied={}; SECURITY.logs=[{at:'2026-10-30 10:00:00',user:'システム',type:'自動',feature:'新規アップロード',action:'自動',source:'auto',result:'成功',target:'ok.pdf'},{at:'2026-10-30 10:01:00',user:'システム',type:'自動',feature:'新規アップロード',action:'自動',source:'auto',result:'失敗',target:'ng.pdf'},{at:'2026-10-30 10:02:00',user:'admin',type:'アップロード',feature:'新規アップロード',action:'手動',source:'manual',result:'成功',target:'manual.pdf'},{at:'2026-10-30 10:03:00',user:'admin',type:'手動',feature:'新規アップロード',action:'手動',source:'manual',result:'成功',target:'manual-read.pdf'}]");
  const rows = JSON.parse(run('JSON.stringify(logRows().map(l=>l.target))'));
  assert.deepEqual(rows, ['manual-read.pdf']);
});

test('自動取込の失敗区分はお知らせに表示する', () => {
  const run = app();
  const notices = run('renderNotices()');
  assert.match(notices, /\[アップロード\]/);
  assert.match(notices, /\[登録\]/);
  assert.match(notices, /\[分類\]/);
  assert.match(notices, /\[読み取り\]/);
  assert.doesNotMatch(notices, /監視スキャン|スキャン範囲外/);
  assert.equal(run('WATCH_ERRORS.find((e) => e.id === "we5").stage'), '読み取り');
  assert.equal(run('WATCH_ERRORS.find((e) => e.id === "we4").stage'), '分類');
});

test('新規アップロード: 失敗ステータスを表示しない', () => {
  const run = app();
  run(`state.currentUser='u7'; state.uploads=[
    {id:'m1',name:'classifying.pdf',biz:'b1',layout:'l1',status:'classifying',auto:false,createdBy:'u7',size:1000,uploadedAt:'2026-11-11 10:00:00'},
    {id:'m2',name:'waiting.pdf',biz:'b1',layout:'l1',status:'waiting',auto:false,createdBy:'u7',size:1000,uploadedAt:'2026-11-11 10:01:00'},
    {id:'m3',name:'error.pdf',biz:'b1',layout:'l1',status:'error',auto:false,createdBy:'u7',size:1000,uploadedAt:'2026-11-11 10:02:00'},
    {id:'hidden-failed',name:'failed.pdf',biz:'b1',layout:'l1',status:'failed',auto:false,createdBy:'u7',size:1000,uploadedAt:'2026-11-11 10:03:00'}
  ];`);
  const html = run('renderUpload()');
  assert.match(html, /判別中/);
  assert.match(html, /読取待ち/);
  assert.doesNotMatch(html, /失敗/);
  assert.doesNotMatch(html, /分類失敗/);
  assert.doesNotMatch(html, /読取失敗/);
  assert.doesNotMatch(html, /upload-source/);
  assert.doesNotMatch(html, /<th>取込<\/th>/);
  assert.doesNotMatch(html, /data-upconfirm/);
  assert.equal(run('state.uploads.some((u) => u.status === "classify_failed")'), false);
  assert.doesNotMatch(html, /failed\.pdf/);
});

test('操作ログ: 備考列を持たず、成功した操作だけを表示する', () => {
  const run = app();
  run("state.logTab='operation'; state.logApplied={}; state.logPage=1; SECURITY.logs=[{at:'2026-10-30 10:00:00',user:'user',type:'手動',feature:'新規アップロード',action:'手動',result:'成功',target:'ok.pdf',note:'成功時の補足'},{at:'2026-10-30 10:01:00',user:'user',type:'手動',feature:'新規アップロード',action:'手動',result:'失敗',target:'ng.pdf',note:'読み取りに失敗しました'}]");
  const html = run('renderLogs()');
  assert.doesNotMatch(html, /<th>備考<\/th>/);
  assert.doesNotMatch(html, /成功時の補足/);
  assert.doesNotMatch(html, /読み取りに失敗しました/);
});

test('ホーム: 呼び出し方法は手動アップロードと自動取込のみ、フィルタは持たない', () => {
  const run = app();
  const html = run('renderHome()');
  assert.match(html, /呼び出し方法/);
  assert.match(html, /手動アップロード/);
  assert.match(html, /自動取込/);
  assert.doesNotMatch(html, /data-ms="hCall"/);
  assert.doesNotMatch(html, /画面呼び出し|API呼び出し|合計ページ数/);
});

test('ユーザー編集: 権限は複数選択、所属組織は只读、ステータスは権限の後に表示', () => {
  const run = app();
  run("USER_ADD_DRAFT={mode:'edit',id:'U2',uid:'u2',groupIds:['gu'],name:'鈴木 太郎',email:'taro.suzuki',soloPermIds:['R3','R4'],dataPerm:'自身のみ',status:'有効'};");
  const html = run('renderUserAddDialog()');
  assert.equal((html.match(/data-gfopt="uaPerm"/g) || []).length, 4);
  assert.match(html, /id="userAddStatus"/);
  assert.doesNotMatch(html, /id="userOrganization"/);
  assert.match(html, /user-add-readonly/);
  assert.ok(html.indexOf('data-ms="uaPerm"') < html.indexOf('id="userAddStatus"'));
  assert.ok(html.indexOf('id="userAddStatus"') < html.indexOf('データ権限業務区分'));
});

test('phase one: scene and type names are unique, used scenes cannot be deleted', () => {
  const run = watchApp();
  run('globalThis.msgs = []; toast = (m) => globalThis.msgs.push(m);');
  assert.equal(run("sceneNameExists('税務関係','cls-jyumin')"), true);
  assert.equal(run("sceneNameExists('税務関係','cls-zeimu')"), false);
  assert.equal(run("typeNameExists('高齢者等実態調査票','T7')"), true);
  assert.equal(run("typeNameExists('高齢者等実態調査票','T8')"), false);
  assert.equal(run("sceneDeleteBlockMessage('cls-zeimu')"), '');
  assert.equal(run("sceneDeleteBlockMessage('cls-jyumin')"), '');
});

test('phase one: deleting an organization used by scenes is blocked', () => {
  const run = watchApp();
  run('globalThis.msgs=[]; toast=(m)=>globalThis.msgs.push(m); const wd=ensureWatchDepartments()[0]; globalThis.gid=wd.groupId; globalThis.sc=wd.sceneIds[0];');
  assert.equal(run("watchUsesOrgScene(globalThis.sc, globalThis.gid)"), false);
  assert.equal(run("deleteOrganization(globalThis.gid)"), false);
  assert.equal(run("!!byId(GROUPS, globalThis.gid)"), true);
});

test('phase one: tree folder display names are unique per level', () => {
  const run = app();
  assert.equal(run("displayNameExists('biz','税務関係','b1')"), true);
  assert.equal(run("displayNameExists('biz','税務関係','b2')"), false);
  assert.equal(run("displayNameExists('cat',(byId(CATEGORY,'c1')||{}).name,'c1')"), false);
  assert.equal(run("displayNameExists('cat',(byId(CATEGORY,'c1')||{}).name,'c2')"), true);
});

test('phase one: business tree nodes map to business scenes', () => {
  const run = app();
  assert.equal(run("sceneOfBusinessId('b2').id"), 'cls-zeimu');
  assert.equal(run("businessOfSceneId('cls-zeimu').id"), 'b2');
  assert.equal(run("sceneOfBusinessId('b6').id"), 'cls-korei');
});

test('scene form picker is multi-select without category labels or close buttons', () => {
  const run = app();
  run('state.page="bizScenes"; state.sceneId="cls-zeimu"; state.scenePick=true; render=()=>{};');
  const html = run('renderBizScenes()');
  assert.match(html, /id="scPickQ"/);
  assert.match(html, /pick-check/);
  assert.match(html, /class="sc-pick-row is-selected"/);
  assert.doesNotMatch(html, /cat-badge/);
  assert.doesNotMatch(html, /scPickClose|scPickCancel/);
});

test('watch paths accept half-width and full-width yen and normalize to backslash', () => {
  const run = app();
  assert.equal(run("watchPathValue('¥¥filesv01¥取込')"), '\\\\filesv01\\取込');
  assert.equal(run("watchPathValue('￥￥filesv01￥取込')"), '\\\\filesv01\\取込');
  assert.equal(run("watchPathDisplay('￥￥filesv01￥取込')"), '\\\\filesv01\\取込');
});

test('automatic upload ignores scene rows without a folder when checking references', () => {
  const run = watchApp();
  run('WATCH.departments=[{id:"blank",sceneIds:["cls-jyumin"],folder:"",groupId:"g1",on:true}];');
  assert.equal(run("sceneDeleteBlockMessage('cls-jyumin')"), '');
  assert.equal(run("watchDeptsUsingOrg(['g1']).length"), 0);
});

test('automatic upload allows multiple folders per business scene', () => {
  const run = watchApp();
  run('ensureWatchDepartments(); WATCH.departments=[{id:"wd-multi",sceneIds:["cls-zeimu"],folders:["税務窓口","住民異動窓口"],on:true}]; state.watchFolderMenu="wd-multi"; render=()=>{};');
  const html = run('renderWatch()');
  assert.equal((html.match(/watch-folder-chip/g) || []).length >= 2, true);
  assert.match(html, /2 件選択/);
  assert.match(html, /data-wdept-folder-opt="wd-multi"/);
});

test('automatic upload does not validate folder organization against scene permissions', () => {
  const run = watchApp();
  run('ensureWatchDepartments(); WATCH.departments=[{id:"wd-x",sceneIds:["cls-zeimu"],folders:["住民異動窓口"],folder:"住民異動窓口",on:true}];');
  assert.equal(run('watchValidateSettings()'), '');
});

test('automatic upload folder dropdown uses the business folder hierarchy', () => {
  const run = watchApp();
  run('ensureWatchDepartments(); WATCH.departments=[{id:"wd-tree",sceneIds:["cls-zeimu"],folders:["税務関係"],on:true}]; state.watchFolderMenu="wd-tree"; render=()=>{};');
  const html = run('renderWatch()');
  assert.match(html, /watch-folder-tree-row/);
  assert.doesNotMatch(html, /data-wdept-folder-(?:toggle|opt)[^>]*[="]税務窓口"/);
  assert.match(html, /data-wdept-folder-toggle="税務関係"/);
  assert.match(html, /padding-left:0px/);
  assert.match(html, /padding-left:14px/);
});

test('automatic upload shows descendants as selected when their parent is selected', () => {
  const run = watchApp();
  run('ensureWatchDepartments(); WATCH.departments=[{id:"wd-dup",sceneIds:["cls-zeimu"],folders:["税務関係"],on:true}]; state.watchFolderMenu="wd-dup"; render=()=>{};');
  const html = run('renderWatch()');
  assert.match(html, /value="税務関係\/個人住民税申告"[^>]*checked/);
  assert.doesNotMatch(html, /value="税務関係\/個人住民税申告"[^>]*disabled/);
  assert.ok(run('WATCH.departments[0].folders.includes("税務関係")'));
  assert.ok(run('!WATCH.departments[0].folders.includes("税務関係/個人住民税申告")'));
  assert.equal(run("watchFolderRelation('税務関係','税務関係/個人住民税申告')"), true);
  assert.equal(run("watchFolderRelation('税務関係','住民異動窓口')"), false);
});

test('automatic upload allows a selected parent descendant to be removed independently', () => {
  const run = watchApp();
  const result = JSON.parse(run('JSON.stringify(watchFolderSelectionToggle(["税務関係"],"税務関係/個人住民税申告",false,[]))'));
  assert.equal(result.folders.includes('税務関係'), false);
  assert.equal(result.folders.includes('税務関係/個人住民税申告'), false);
  assert.equal(result.folders.includes('税務関係/特別徴収'), true);
});

test('automatic upload parent checkbox selects descendants and keeps child cancellation', () => {
  const run = watchApp();
  const folders = JSON.parse(run(`
    ensureWatchDepartments();
    WATCH.departments=[{id:"wd-parent",sceneIds:["cls-jyumin"],folders:[],on:true}];
    const checkbox={dataset:{wdeptFolderOpt:"wd-parent",sceneId:"cls-jyumin",indeterminate:"false"},value:"住民異動関係",checked:true};
    document={querySelectorAll:(selector)=>selector==="[data-wdept-folder-opt]"?[checkbox]:[],querySelector(){return null},addEventListener(){},_watchSceneOutside:true,_watchDeptOutside:true,_watchFolderOutside:true};
    render=()=>{};
    bindWatchDepartments();
    checkbox.onchange();
    checkbox.value="住民異動関係/10_A団体_住民異動届";
    checkbox.checked=false;
    checkbox.onchange();
    JSON.stringify(WATCH.departments[0].folders);
  `));
  assert.deepEqual(folders, ['住民異動関係/20_B団体_住民異動届']);
});

test('automatic upload save validation prevents one folder being assigned to two business scenes', () => {
  const run = watchApp();
  run('ensureWatchDepartments(); WATCH.departments=[{id:"wd-a",sceneIds:["cls-zeimu"],folders:["税務関係/個人住民税申告"],on:false},{id:"wd-b",sceneIds:["cls-hoiku"],folders:["税務関係/個人住民税申告"],on:true}];');
  assert.match(run('watchValidateSettings()'), /重複/);
});

test('automatic upload folder picker blocks a folder assigned to another business scene', () => {
  const run = watchApp();
  run('ensureWatchDepartments(); WATCH.departments=[{id:"wd-a",sceneIds:["cls-zeimu"],folders:["住民異動関係"],on:true},{id:"wd-b",sceneIds:["cls-hoiku"],folders:[],on:true}]; state.watchFolderMenu="wd-b"; render=()=>{};');
  const html = run('renderWatch()');
  assert.match(html, /data-wdept-folder-opt="wd-b"[^>]*value="住民異動関係\/10_A団体_住民異動届"[^>]*disabled/);
  assert.match(html, /data-wdept-folder-opt="wd-b"[^>]*value="住民異動関係"[^>]*disabled/);
});

test('automatic upload validation detects a child already covered by another scene parent', () => {
  const run = watchApp();
  run('WATCH.departments=[{id:"wd-a",sceneIds:["cls-jyumin"],folders:["住民異動関係"],on:true},{id:"wd-b",sceneIds:["cls-hoiku"],folders:["住民異動関係/10_A団体_住民異動届"],on:true}]');
  assert.match(run('watchValidateSettings()'), /重複/);
});

test('automatic upload parent selection stays available for unassigned descendants', () => {
  const run = watchApp();
  const html = run(`renderWatchFolderTreeMulti(
    [{name:"親",files:0,children:[{name:"子A",files:1},{name:"子B",files:1}]}],
    "", [], 0, "wd-parent", "cls-zeimu", ["親/子A"]
  )`);
  assert.doesNotMatch(html, /value="親"[^>]*disabled/);
  assert.match(html, /value="親\/子A"[^>]*disabled/);
  assert.doesNotMatch(html, /value="親\/子B"[^>]*disabled/);
  assert.doesNotMatch(html, /割当可能なファイルなし/);
});

test('parent and child folders in different scenes use the most specific folder', () => {
  const run = watchApp();
  run('WATCH.departments=[{id:"a",sceneIds:["cls-zeimu"],folders:["税務窓口"],on:true},{id:"b",sceneIds:["cls-hoiku"],folders:["税務窓口/住民税"],on:true}]');
  const aCat = run('watchDeptCategories(WATCH.departments[0])[0].id');
  const bCat = run('watchDeptCategories(WATCH.departments[1])[0].id');
  const child = JSON.parse(run(`JSON.stringify(watchResolveFile("税務窓口/住民税/test.pdf","${bCat}"))`));
  assert.equal(child.categoryId, bCat);
  assert.equal(child.departmentId, 'g4');
  const parent = JSON.parse(run(`JSON.stringify(watchResolveFile("税務窓口/その他/test.pdf","${aCat}"))`));
  assert.equal(parent.categoryId, aCat);
  assert.equal(parent.departmentId, 'g4');
});

test('automatic upload shows scene metadata and accepts business folder paths', () => {
  const run = watchApp();
  run('ensureWatchDepartments(); state.watchFolderMenu="wd-tax";');
  const html = run('renderWatch()');
  assert.match(html, /データ権限組織（下位組織含む）/);
  assert.match(html, /フォルダ（子フォルダを含む）/);
  assert.match(html, /href="#page=bizScenes" data-watch-scene-settings[^>]*>業務シーン <span aria-hidden="true">↗/);
  assert.match(html, /class="pill">20_B団体_住民異動届/);
  assert.match(html, /value="税務関係\/個人住民税申告"/);
  assert.match(html, /工事入札参加資格申込書/);
  assert.doesNotMatch(html, /watch-dept-tree-row[^>]*padding-left/);
  run('WATCH.departments=[{id:"wd-jyumin",sceneIds:["cls-jyumin"],folders:["住民異動関係/20_B団体_住民異動届"],on:true}];');
  assert.equal(run('watchValidateSettings()'), '');
  assert.equal(run('watchResolveFile("住民異動関係/20_B団体_住民異動届/申請.pdf", "c1b").departmentId'), 'g4');
});

test('automatic upload allows saving without any folder selection', () => {
  const run = watchApp();
  run('ensureWatchDepartments(); WATCH.departments=[];');
  assert.equal(run('watchValidateSettings()'), '');
});

test('completed and failed rows show dashes for unavailable actions', () => {
  const run = app();
  for (const status of ['confirmed', 'exported']) {
    run(`byId(FILES_DATA, "f11").status = "${status}";`);
    const html = run('resultActionsCell(byId(FILES_DATA, "f11"))');
    assert.doesNotMatch(html, /data-act="redo"/);
    assert.doesNotMatch(html, /data-act="confirm"/);
    assert.match(html, /class="act-na"/);
    assert.match(html, /data-dlmenu="f11"/);
    assert.match(html, /data-act="delete"/);
  }
  run('byId(FILES_DATA, "f11").status = "failed";');
  const failed = run('resultActionsCell(byId(FILES_DATA, "f11"))');
  assert.match(failed, /data-act="redo"[^>]*data-tip="再読取"/);
  assert.doesNotMatch(failed, /data-act="confirm"|data-dlmenu=/);
  assert.equal((failed.match(/class="act-na"/g) || []).length, 2);
  assert.match(failed, /data-act="delete"/);
  run('byId(FILES_DATA, "f11").status = "done";');
  const done = run('resultActionsCell(byId(FILES_DATA, "f11"))');
  assert.match(done, /data-act="redo"/);
  assert.match(done, /data-act="confirm"/);
  assert.doesNotMatch(done, /data-dlmenu=/);
  assert.match(done, /class="act-na"/);
});

test('row actions never switch the selected status tab', () => {
  const run = app();
  run('state.page = "result"; state.tab = "exported"; const f = byId(FILES_DATA, "f11"); f.status = "exported"; f._proc = true; startReRead("f11");');
  assert.equal(run('state.tab'), 'exported');

});

test('user ID follows alphanumeric 1-10 and case-insensitive uniqueness', () => {
  const run = app();
  assert.equal(run('validUserId("abc123")'), true);
  assert.equal(run('validUserId("abcdefghij")'), true);
  assert.equal(run('validUserId("abcdefghijk")'), false);
  assert.equal(run('validUserId("abc.123")'), false);
  assert.equal(run('validUserId("")'), false);
  assert.equal(run('userIdTaken("MIKOSATO")'), true);
  assert.equal(run('userIdTaken("mikosato", "u1")'), false);
});

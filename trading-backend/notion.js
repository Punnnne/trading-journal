const { Client } = require('@notionhq/client');

const notion = new Client({ auth: process.env.NOTION_API_KEY });
const DB_ID  = process.env.NOTION_DATABASE_ID;

// ── Helper: extract plain text from rich_text / title ───────
function getText(prop) {
  if (!prop) return '';
  if (prop.type === 'title')     return prop.title.map(t => t.plain_text).join('');
  if (prop.type === 'rich_text') return prop.rich_text.map(t => t.plain_text).join('');
  return '';
}

function getSelect(prop) {
  return prop?.select?.name || '';
}

function getDate(prop) {
  return prop?.date?.start || '';
}

function getNumber(prop) {
  return prop?.number ?? null;
}

// ── Map a Notion page → clean trade object ───────────────────
function mapPage(page) {
  const p = page.properties;
  return {
    id:           page.id,
    source:       'notion',
    pair:         getSelect(p['Pair']),
    result:       getSelect(p['Result']),
    session:      getSelect(p['Session']),
    type:         getSelect(p['Type']),
    tradeDate:    getDate(p['Trade Date']) || getDate(p['Date']),
    entryContext: getText(p['Entry Context']) || getText(p['Name']) || getText(p['title']),
    feedback:     getText(p['Feedback']),
    entry:        getNumber(p['Entry']),
    sl:           getNumber(p['SL']),
    tp:           getNumber(p['TP']),
    riskPct:      getNumber(p['Risk %']),
    initialBalance: getNumber(p['Initial Balance']),
    notionUrl:    page.url,
  };
}

// ── Fetch ALL trades (handles pagination) ───────────────────
async function fetchAllTrades() {
  const trades = [];
  let cursor = undefined;

  do {
    const res = await notion.databases.query({
      database_id: DB_ID,
      start_cursor: cursor,
      page_size: 100,
      sorts: [{ property: 'Trade Date', direction: 'descending' }],
    });

    res.results.forEach(page => trades.push(mapPage(page)));
    cursor = res.has_more ? res.next_cursor : undefined;
  } while (cursor);

  return trades;
}

// ── Create a new trade in Notion ────────────────────────────
async function createTrade({ pair, result, session, type, tradeDate, entryContext, feedback }) {
  const properties = {};

  if (pair)    properties['Pair']    = { select: { name: pair } };
  if (result)  properties['Result']  = { select: { name: result } };
  if (session) properties['Session'] = { select: { name: session } };
  if (type)    properties['Type']    = { select: { name: type } };

  if (tradeDate) {
    properties['Trade Date'] = { date: { start: tradeDate } };
    properties['Date']       = { date: { start: tradeDate } };
  }

  // Try both common title field names
  const titleProp = entryContext || 'New Trade';
  properties['Name'] = { title: [{ text: { content: titleProp } }] };

  if (entryContext) {
    properties['Entry Context'] = { rich_text: [{ text: { content: entryContext } }] };
  }

  if (feedback) {
    properties['Feedback'] = { rich_text: [{ text: { content: feedback } }] };
  }

  const page = await notion.pages.create({
    parent: { database_id: DB_ID },
    properties,
  });

  return mapPage(page);
}

// ── Delete (archive) a Notion page ─────────────────────────
async function deleteTrade(pageId) {
  await notion.pages.update({ page_id: pageId, archived: true });
}

module.exports = { fetchAllTrades, createTrade, deleteTrade };

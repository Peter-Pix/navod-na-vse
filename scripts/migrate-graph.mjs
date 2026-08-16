// Migrační skript: manuals -> nodes (Graph-based vědomostní báze)
// Spustit: node scripts/migrate-graph.mjs
import Database from 'better-sqlite3';
import { randomUUID } from 'crypto';

const db = new Database('sqlite.db');

console.log('=== MIGRACE: manuals -> nodes (Graph-based) ===\n');

// 1. Vytvoření nových tabulek (pokud neexistují)
console.log('1. Vytvářím nové graph tabulky...');
db.exec(`
  CREATE TABLE IF NOT EXISTS nodes (
    id TEXT PRIMARY KEY,
    type TEXT NOT NULL,
    name TEXT NOT NULL,
    content TEXT,
    metadata TEXT,
    embedding TEXT
  );

  CREATE TABLE IF NOT EXISTS edges (
    id TEXT PRIMARY KEY,
    from_node_id TEXT NOT NULL REFERENCES nodes(id),
    to_node_id TEXT NOT NULL REFERENCES nodes(id),
    relation_type TEXT NOT NULL,
    weight REAL DEFAULT 1.0,
    metadata TEXT
  );

  CREATE INDEX IF NOT EXISTS from_node_idx ON edges(from_node_id);
  CREATE INDEX IF NOT EXISTS to_node_idx ON edges(to_node_id);

  CREATE TABLE IF NOT EXISTS taxonomy (
    id TEXT PRIMARY KEY,
    node_id TEXT NOT NULL REFERENCES nodes(id),
    parent_id TEXT REFERENCES nodes(id),
    level INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS node_tags (
    node_id TEXT NOT NULL REFERENCES nodes(id),
    tag_id INTEGER NOT NULL REFERENCES tags(id),
    PRIMARY KEY (node_id, tag_id)
  );
`);
console.log('   ✓ Tabulky vytvořeny');

// 2. Migrace existujících manuálů do nodes
console.log('\n2. Migruji existující manuály do nodes...');
const manuals = db.prepare('SELECT * FROM manuals').all();
let migrated = 0;

const insertManualNode = db.prepare(`
  INSERT INTO nodes (id, type, name, content, metadata)
  VALUES (?, 'MANUAL', ?, ?, ?)
`);

for (const m of manuals) {
  const nodeId = randomUUID();
  const metadata = JSON.stringify({
    marketing: m.marketing,
    stats: m.stats,
    userId: m.userId,
    createdAt: m.createdAt,
    legacyManualId: m.id,
  });
  insertManualNode.run(nodeId, m.title, m.content, metadata);
  migrated++;
}
console.log(`   ✓ Migrováno ${migrated} manuálů`);

// 3. Migrace manual_tags -> node_tags
console.log('\n3. Migruji manual_tags -> node_tags...');
const manualTags = db.prepare('SELECT * FROM manual_tags').all();
const findNodeByLegacyId = db.prepare("SELECT id FROM nodes WHERE json_extract(metadata, '$.legacyManualId') = ?");
const insertNodeTag = db.prepare('INSERT OR IGNORE INTO node_tags (node_id, tag_id) VALUES (?, ?)');

let tagLinks = 0;
for (const mt of manualTags) {
  const node = findNodeByLegacyId.get(mt.manualId);
  if (node) {
    insertNodeTag.run(node.id, mt.tagId);
    tagLinks++;
  }
}
console.log(`   ✓ Propojeno ${tagLinks} tagů`);

// 4. Vytvoření základní taxonomie (kategorie z tagů)
console.log('\n4. Vytvářím základní taxonomii z tagů...');
const allTags = db.prepare('SELECT * FROM tags').all();
const insertAnyNode = db.prepare(`
  INSERT INTO nodes (id, type, name, content, metadata)
  VALUES (?, ?, ?, ?, ?)
`);
const insertTaxonomy = db.prepare('INSERT OR IGNORE INTO taxonomy (id, node_id, parent_id, level) VALUES (?, ?, ?, ?)');

let taxonomies = 0;
for (const t of allTags) {
  const catId = randomUUID();
  insertAnyNode.run(catId, 'CATEGORY', t.name, null, JSON.stringify({ tagId: t.id }));
  insertTaxonomy.run(randomUUID(), catId, null, 0);
  taxonomies++;
}
console.log(`   ✓ Vytvořeno ${taxonomies} kategorií`);

// 5. Vytvoření vztahů mezi manuály a jejich kategoriemi
console.log('\n5. Propojuji manuály s kategoriemi (edges)...');
const insertEdge = db.prepare(`
  INSERT INTO edges (id, from_node_id, to_node_id, relation_type, weight)
  VALUES (?, ?, ?, 'PART_OF', 1.0)
`);

let edges = 0;
const nodeTagsAll = db.prepare('SELECT * FROM node_tags').all();
const findCategoryByTagId = db.prepare("SELECT id FROM nodes WHERE type = 'CATEGORY' AND json_extract(metadata, '$.tagId') = ?");

for (const nt of nodeTagsAll) {
  const cat = findCategoryByTagId.get(nt.tag_id);
  if (cat) {
    insertEdge.run(randomUUID(), nt.node_id, cat.id);
    edges++;
  }
}
console.log(`   ✓ Vytvořeno ${edges} vztahů PART_OF`);

// 6. Verifikace
console.log('\n=== VERIFIKACE ===');
const nodeCount = db.prepare('SELECT COUNT(*) as c FROM nodes').get();
const edgeCount = db.prepare('SELECT COUNT(*) as c FROM edges').get();
const taxCount = db.prepare('SELECT COUNT(*) as c FROM taxonomy').get();
console.log(`   Nodes: ${nodeCount.c}`);
console.log(`   Edges: ${edgeCount.c}`);
console.log(`   Taxonomy: ${taxCount.c}`);

console.log('\n✅ Migrace dokončena!');
db.close();

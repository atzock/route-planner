// Benutzer verwalten: add <name> | passwd <name> | delete <name> | list
import { createInterface } from 'node:readline';
import { Writable } from 'node:stream';
import { hash } from '@node-rs/argon2';
import { openDb } from '../src/lib/server/schema.ts';

const [command, name] = process.argv.slice(2);
const db = openDb();

function askHidden(prompt: string): Promise<string> {
  let muted = false;
  const output = new Writable({
    write(chunk, _enc, done) {
      if (!muted) process.stdout.write(chunk);
      done();
    }
  });
  const rl = createInterface({ input: process.stdin, output, terminal: process.stdin.isTTY });
  return new Promise((resolve) => {
    rl.question(prompt, (answer) => {
      rl.close();
      process.stdout.write('\n');
      resolve(answer);
    });
    muted = true;
  });
}

if (command === 'list') {
  for (const u of db.prepare('SELECT name FROM users ORDER BY name').all()) console.log(u.name);
} else if (command === 'delete' && name) {
  console.log(db.prepare('DELETE FROM users WHERE name = ?').run(name).changes ? 'Gelöscht.' : 'Nicht gefunden.');
} else if ((command === 'add' || command === 'passwd') && name) {
  const password = await askHidden('Passwort (mind. 10 Zeichen): ');
  if (password.length < 10) {
    console.error('Passwort zu kurz.');
    process.exit(1);
  }
  const passwordHash = await hash(password);
  if (command === 'add') {
    db.prepare('INSERT INTO users (name, password_hash) VALUES (?, ?)').run(name, passwordHash);
  } else {
    const user = db.prepare('SELECT id FROM users WHERE name = ?').get(name);
    if (!user) {
      console.error('Nicht gefunden.');
      process.exit(1);
    }
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(passwordHash, user.id);
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(user.id);
  }
  console.log('Gespeichert.');
} else {
  console.error('Aufruf: npm run user -- add|passwd|delete <name> oder list');
  process.exit(1);
}

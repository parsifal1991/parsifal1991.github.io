// Projektkártyák kirajzolása, projekt-részletek ablak, e-mail másolás.

import { STAGES, GAMES, WEBSITES } from './projects.js';
import { escapeHtml } from './demo/engine.js';
import { openGame } from './demo/controller.js';

// ---------- Kis HTML-segédek ----------

function listHtml(items) {
  if (!items) return '';
  return `<ul>${items.map(item => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`;
}

function tagsHtml(tags) {
  return `<div class="tags">${tags.map(tag => `<span class="tag">${escapeHtml(tag)}</span>`).join('')}</div>`;
}

const CREDIT = '';

// ---------- Játékkártyák ----------

function gameCardHtml(game) {
  const badge = game.demo
    ? '<span class="badge playable">▶ Böngészőben játszható</span>'
    : '<span class="badge">Godot projekt</span>';
  const art = game.cardArt
    .map(([sprite, size]) => `<img class="${size}" src="img/${sprite}.svg" alt="" loading="lazy" decoding="async">`)
    .join('');
  const progress = (game.stage + 1) * 25;

  return `
    <article class="game-card">
      <div class="game-art ${game.artStyle}">${badge}${art}</div>
      <div class="game-info">
        <div class="subtitle">${escapeHtml(game.subtitle)}</div>
        <h3>${escapeHtml(game.title)}</h3>
        <p>${escapeHtml(game.description)}</p>
        ${listHtml(game.highlights)}
        <div class="progress">${STAGES[game.stage]}<span class="bar"><i style="width:${progress}%"></i></span></div>
        ${tagsHtml(game.tags)}
        ${CREDIT}
        <div class="actions">
          ${game.demo ? `<button class="btn primary" data-play="${game.demo}">▶ Kipróbálom</button>` : ''}
          <button class="btn-ghost" data-game="${game.id}">Betekintés a projektbe</button>
        </div>
        ${game.demo ? '<div class="demo-note">A demó a Godot-játék egyszerűsített, böngészőre írt változata – a játékmenetet mutatja be.</div>' : ''}
      </div>
    </article>`;
}

// ---------- Weboldal-kártyák ----------

function websiteCardHtml(site) {
  return `
    <article class="web-card${site.featured ? ' featured' : ''}">
      <div class="browser-frame">
        <div class="browser">
          <div class="browser-bar"><i></i><i></i><i></i><span>${escapeHtml(site.address)}</span></div>
          <a href="${site.url}" target="_blank" rel="noopener" aria-label="${escapeHtml(site.title)} megnyitása"><img src="img/${site.image}.jpg" alt="${escapeHtml(site.title)} – a weboldal nyitóképernyője" loading="lazy"></a>
        </div>
      </div>
      <div class="web-info">
        <div class="subtitle">${escapeHtml(site.subtitle)}</div>
        <h3>${escapeHtml(site.title)}</h3>
        <p>${escapeHtml(site.description)}</p>
        ${listHtml(site.highlights)}
        ${tagsHtml(site.tags)}
        ${CREDIT}
        <div class="actions">
          <a class="btn-open" href="${site.url}" target="_blank" rel="noopener">▶ Weboldal megnyitása</a>
          <button class="btn-details" data-site="${site.id}">Részletek</button>
        </div>
      </div>
    </article>`;
}

document.getElementById('game-list').innerHTML = GAMES.map(gameCardHtml).join('');
document.getElementById('web-list').innerHTML = WEBSITES.map(websiteCardHtml).join('');

// ---------- Projekt-részletek ablak ----------

const projectDialog = document.getElementById('project-dialog');

function openProjectDetails(project, isGame) {
  document.getElementById('project-label').textContent =
    isGame ? `Godot projekt · ${STAGES[project.stage]}` : 'Webalkalmazás';
  document.getElementById('project-title').textContent = project.title;
  document.getElementById('project-subtitle').textContent = project.subtitle;

  let html = `<p style="margin:0">${escapeHtml(project.description)}</p>`;

  if (isGame && project.gallery) {
    const figures = project.gallery
      .map(([sprite, name]) => `<figure><img src="img/${sprite}.svg" alt="${escapeHtml(name)}">${escapeHtml(name)}</figure>`)
      .join('');
    html += `<div><h4>Grafikák a játékból</h4><div class="gallery">${figures}</div></div>`;
  }

  html += `
    <div class="two-cols">
      <div><h4>Funkciók</h4>${listHtml(project.features || project.highlights)}</div>
      <div><h4>Technikai megoldások</h4>${listHtml(project.tech)}</div>
    </div>`;

  if (project.code) {
    html += `
      <div>
        <h4>Kódrészlet <span class="code-file">· ${escapeHtml(project.code.file)}</span></h4>
        <button class="btn-copy-code" id="copy-code">Kód másolása</button>
        <pre><code>${escapeHtml(project.code.source)}</code></pre>
      </div>`;
  }
  if (project.next) html += `<div><h4>Következő lépések</h4>${listHtml(project.next)}</div>`;
  if (project.note) html += `<p class="note">${escapeHtml(project.note)}</p>`;
  html += tagsHtml(project.tags);
  html += CREDIT;

  document.getElementById('project-body').innerHTML = html;

  const copyButton = document.getElementById('copy-code');
  if (copyButton) {
    copyButton.addEventListener('click', () => copyText(project.code.source, copyButton));
  }

  if (!projectDialog.open) {
    try {
      projectDialog.showModal();
    } catch (e) {
      projectDialog.setAttribute('open', '');
    }
  }
  projectDialog.scrollTop = 0;
}

document.addEventListener('click', event => {
  const gameButton = event.target.closest('[data-game]');
  const siteButton = event.target.closest('[data-site]');
  const playButton = event.target.closest('[data-play]');

  if (gameButton) openProjectDetails(GAMES.find(g => g.id === gameButton.dataset.game), true);
  if (siteButton) openProjectDetails(WEBSITES.find(s => s.id === siteButton.dataset.site), false);
  if (playButton) openGame(playButton.dataset.play);
});

document.getElementById('project-close').addEventListener('click', () => projectDialog.close());

// a sötét háttérre kattintva is bezárul
projectDialog.addEventListener('click', event => {
  if (event.target === projectDialog) projectDialog.close();
});

// ---------- Másolás ----------

async function copyText(text, button, resetLabel) {
  try {
    await navigator.clipboard.writeText(text);
    button.textContent = 'Kimásolva ✓';
  } catch (e) {
    button.textContent = 'Jelöld ki és másold';
  }
  if (resetLabel) setTimeout(() => { button.textContent = resetLabel; }, 2500);
}

const copyEmailButton = document.getElementById('copy-email');
copyEmailButton.addEventListener('click', () => {
  copyText(document.getElementById('email').textContent, copyEmailButton, 'E-mail cím másolása');
});

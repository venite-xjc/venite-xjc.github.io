import { highlightSectionTitles } from '../section-titles/component.js';

class HomepageInterests extends HTMLElement {
  connectedCallback() {
    if (this.annotations) return;
    this.innerHTML = `
      <section class="interests-section section-cell" aria-labelledby="interests-title">
        <h2 id="interests-title">Beyond Research</h2>
        <div data-lang-panel="en">
          <p>I love exploring the outdoors through photography, hiking, trail running
            (ITRA Performance Index: 474), and mountaineering (Goal: Climb Muztagh Ata within 10 years!).</p>
          <p>I also love half marathons (PB: <span class="personal-best">1 h 33 min</span>,
            2025 Nanjing Half Marathon) and badminton, and I trained in 10&nbsp;m air pistol shooting for three years.</p>
        </div>
        <div data-lang-panel="zh" hidden>
          <p>我喜欢探寻野外，例如摄影、短线徒步、越野跑（ITRA 表现指数 474）和登山（阶段性目标是十年内登顶慕士塔格峰）。</p>
          <p>除此之外，我还非常喜欢半程马拉松（个人最佳 <span class="personal-best">1 小时 33 分</span>，2025 南京半程马拉松）、羽毛球，还曾经练习过三年十米气手枪。</p>
        </div>
      </section>`;
    const language = document.documentElement.lang.startsWith('zh') ? 'zh' : 'en';
    this.querySelectorAll('[data-lang-panel]').forEach(panel => {
      panel.hidden = panel.dataset.langPanel !== language;
    });
    this.annotations = highlightSectionTitles(this);
  }

  disconnectedCallback() {
    this.annotations?.forEach(annotation => annotation.remove());
    this.annotations = null;
  }
}

if (!customElements.get('homepage-interests')) {
  customElements.define('homepage-interests', HomepageInterests);
}

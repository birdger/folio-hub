/**
 * assets/main.js — 门户客户端增强：iframe 懒加载提示 + 卡片进入动画。
 * 无框架，原生 IntersectionObserver。
 */

// 卡片进入动画（交错淡入）
const io = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (e.isIntersecting) {
      e.target.classList.add('in');
      io.unobserve(e.target);
    }
  }
}, { threshold: 0.08 });

document.querySelectorAll('.card').forEach((c, i) => {
  c.style.transitionDelay = Math.min(i % 6, 5) * 30 + 'ms';
  io.observe(c);
});

// iframe 懒加载占位：进入视口才真正 src（模板里已写 src，这里只是兜底日志）
document.querySelectorAll('iframe.frame').forEach((f) => {
  f.addEventListener('load', () => f.classList.add('loaded'));
});

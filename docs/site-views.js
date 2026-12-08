const viewCounter = document.querySelector('[data-site-views]');
const previousViews = 520;

if (window.location.hostname === 'perryopytixz.github.io') {
  const counterUrl = new URL('https://hits.sh/perryopytixz.github.io/academic-homepage.svg');
  counterUrl.search = new URLSearchParams({
    label: 'Site views',
    extraCount: String(previousViews),
    style: 'flat-square',
    color: 'transparent',
    labelColor: 'transparent',
  });

  const counterImage = new Image();
  counterImage.alt = 'Site views counter';
  counterImage.height = 20;
  counterImage.referrerPolicy = 'no-referrer';
  counterImage.addEventListener('load', () => {
    viewCounter.append(counterImage);
    viewCounter.hidden = false;
  }, { once: true });
  counterImage.src = counterUrl.href;
} else {
  viewCounter.textContent = `Site views ${previousViews}`;
  viewCounter.hidden = false;
}

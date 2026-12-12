(() => {
  const tool = document.querySelector('.margin-tool');
  if (!tool) return;

  const slider = tool.querySelector('#promo-rate');
  const rate = tool.querySelector('label strong');
  const result = tool.querySelector('.margin-output');
  const targetMargin = 47;
  const rupees = new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR', minimumFractionDigits: 0, maximumFractionDigits: 2
  });

  function updateMargin() {
    const percent = slider.valueAsNumber;
    // Round sales up to the next paise so the margin reaches the target.
    const salesPaise = Math.ceil(targetMargin * 100 * 100 / percent);
    rate.textContent = percent + '%';
    slider.setAttribute('aria-valuetext', rate.textContent);
    result.value = `You need ${rupees.format(salesPaise / 100)} in promotional net sales to earn at least ${rupees.format(targetMargin)} in margin.`;
  }

  slider.addEventListener('input', updateMargin);
  updateMargin();
  tool.hidden = false;
})();

const forecast = document.querySelector('#forecast');
const size = forecast.querySelector('#capacity');
const swap = forecast.querySelector('#swap');
const articles = 100;

function updateEstimate() {
  const trips = Math.ceil(articles / size.valueAsNumber);
  const travel = trips * (swap.checked ? 1 : 10);
  const work = articles * (swap.checked ? 10 : 1);
  const total = travel + work;
  // A single article per request costs 11 ms under either pricing model.
  const baseline = articles * 11;
  forecast.querySelector('#capacity-label').textContent = size.value;
  forecast.querySelector('#trip-cost').textContent = `Round trips: ${travel} ms`;
  forecast.querySelector('#row-cost').textContent = `Articles: ${work} ms`;
  forecast.querySelector('.timeline span:first-child').style.width = `${100 * travel / baseline}%`;
  forecast.querySelector('.timeline span:last-child').style.width = `${100 * work / baseline}%`;
  forecast.querySelector('#estimate').value = `${trips} ${trips === 1 ? 'request' : 'requests'} · ${total} ms · ${Math.round(articles * 1000 / total)} articles/s`;
}

forecast.addEventListener('input', updateEstimate);
updateEstimate();
forecast.hidden = false;

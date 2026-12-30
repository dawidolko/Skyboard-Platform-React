/*
 * The 24 hour Polish trend as two tabs (Base UI): temperature and wind, one full-width chart
 * at a time. Both charts stay in the page, so the prerendered HTML and the page search have
 * their values.
 */
import { Tabs } from '@base-ui/react/tabs';
import { SUMMARY } from '../lib/data';
import { t } from '../lib/i18n';
import { useLocale } from '../lib/router';
import { TrendChart } from './TrendChart';

export function TrendTabs() {
  const locale = useLocale();
  return (
    <Tabs.Root defaultValue="temp" className="tabs-root">
      <Tabs.List className="segments" aria-label={t(locale, 'home.trendTitle')}>
        <Tabs.Tab value="temp" className="segment">
          {t(locale, 'weather.temp')}
        </Tabs.Tab>
        <Tabs.Tab value="wind" className="segment">
          {t(locale, 'weather.wind')}
        </Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel value="temp" className="tab-panel" keepMounted>
        <TrendChart
          series={SUMMARY.polishTempTrend}
          unit="°C"
          title={t(locale, 'home.trendTemp')}
          valueLabel={t(locale, 'weather.temp')}
        />
      </Tabs.Panel>
      <Tabs.Panel value="wind" className="tab-panel" keepMounted>
        <TrendChart
          series={SUMMARY.polishWindTrend}
          unit="kt"
          title={t(locale, 'home.trendWind')}
          valueLabel={t(locale, 'weather.wind')}
        />
      </Tabs.Panel>
    </Tabs.Root>
  );
}

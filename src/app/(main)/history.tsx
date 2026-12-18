import { C, Card, Choice, Empty, Page, S } from '@/features/ui';
import { metrics, type Metric, type Reading } from '@/state/simulation';
import { useStore } from '@/state/store';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Circle, Line, Polyline, Rect, Text as SvgText } from 'react-native-svg';

const ranges = [{ label: '5 min', ms: 300000 }, { label: '1 hour', ms: 3600000 }, { label: '24 hours', ms: 86400000 }];
export default function History() {
  const { data } = useStore();
  const [metric, setMetric] = useState<Metric>('humidity');
  const [range, setRange] = useState(300000);
  const [selectedTime, setSelectedTime] = useState<number | null>(null);
  const [width, setWidth] = useState(300);
  const info = metrics.find(m => m.id === metric)!;
  const readings = data.history.filter(r => r.time >= data.clock - range);
  const step = Math.max(1, Math.ceil(readings.length / 60));
  const points = readings.filter((_, i) => i % step === 0 || i === readings.length - 1);
  const values = readings.map(r => r[metric]);
  const min = values.length ? Math.min(...values) : 0;
  const max = values.length ? Math.max(...values) : 0;
  const lower = Math.max(0, min - Math.max(1, (max - min) / 5));
  const upper = max + Math.max(1, (max - min) / 5);
  const chartHeight = 200;
  const start = points[0]?.time ?? 0;
  const end = points.at(-1)?.time ?? start;
  const x = (r: Reading) => 38 + (end === start ? 0.5 : (r.time - start) / (end - start)) * (width - 50);
  const y = (r: Reading) => 12 + (upper - r[metric]) / (upper - lower) * (chartHeight - 42);
  const selected = points.find(r => r.time === selectedTime) ?? points.at(-1);
  return <Page title="History" subtitle="Explore recorded sensor readings">
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{metrics.map(m => <Choice key={m.id} label={m.label} selected={metric === m.id} onPress={() => { setMetric(m.id); setSelectedTime(null); }} />)}</View>
    <View style={{ flexDirection: 'row', gap: 8 }}>{ranges.map(r => <Choice key={r.ms} label={r.label} selected={range === r.ms} onPress={() => { setRange(r.ms); setSelectedTime(null); }} />)}</View>
    {!points.length ? <Empty icon="stats-chart-outline" title="No readings in this period" detail="Connect the simulated device to collect readings." /> :
      <Card>
        <Text style={S.heading}>{info.label} trend</Text><Text style={S.muted}>{readings.length} recorded samples · {info.unit}</Text>
        <View onLayout={e => setWidth(Math.max(100, e.nativeEvent.layout.width))}>
          <Svg width="100%" height={chartHeight} viewBox={`0 0 ${width} ${chartHeight}`}>
            {[0, 1, 2, 3, 4].map(i => { const yy = 12 + i * (chartHeight - 42) / 4; return <ReactGrid key={i} y={yy} width={width} value={upper - i * (upper - lower) / 4} />; })}
            <Polyline points={points.map(r => `${x(r)},${y(r)}`).join(' ')} stroke={info.color} strokeWidth={2.5} fill="none" strokeLinejoin="round" />
            {selected && <><Line x1={x(selected)} x2={x(selected)} y1={12} y2={chartHeight - 30} stroke={info.color} strokeDasharray="4 4" /><Circle cx={x(selected)} cy={y(selected)} r={5} fill={info.color} stroke="white" strokeWidth={2} /></>}
            <Rect x={36} y={0} width={width - 36} height={chartHeight - 24} fill="transparent" onPress={e => {
              const tap = e.nativeEvent.locationX;
              if (typeof tap === 'number') setSelectedTime(points.reduce((best, r) => Math.abs(x(r) - tap) < Math.abs(x(best) - tap) ? r : best).time);
            }} />
            <SvgText x={38} y={chartHeight - 8} fontSize={10} fill={C.muted}>{new Date(start).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</SvgText>
            <SvgText x={width - 10} y={chartHeight - 8} fontSize={10} textAnchor="end" fill={C.muted}>{new Date(end).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</SvgText>
          </Svg>
        </View>
        {selected && <View style={{ backgroundColor: C.pale, padding: 12, borderRadius: 12, gap: 5 }}><Text style={S.heading}>{selected[metric]} {info.unit}</Text><Text style={S.muted}>{new Date(selected.time).toLocaleString()}</Text><View style={S.between}><Pressable accessibilityRole="button" onPress={() => setSelectedTime(points[Math.max(0, points.indexOf(selected) - 1)].time)}><Text style={{ color: C.primary, fontWeight: '700', padding: 8 }}>‹ Previous</Text></Pressable><Pressable accessibilityRole="button" onPress={() => setSelectedTime(points[Math.min(points.length - 1, points.indexOf(selected) + 1)].time)}><Text style={{ color: C.primary, fontWeight: '700', padding: 8 }}>Next ›</Text></Pressable></View></View>}
        <View style={S.between}>{[['Min', min], ['Average', values.reduce((sum, n) => sum + n, 0) / values.length], ['Max', max]].map(([label, value]) => <View key={label}><Text style={S.muted}>{label}</Text><Text style={S.heading}>{Number(value).toFixed(1)}</Text></View>)}</View>
      </Card>}
  </Page>;
}
function ReactGrid({ y, width, value }: { y: number; width: number; value: number }) {
  return <><Line x1={38} x2={width - 12} y1={y} y2={y} stroke={C.border} /><SvgText x={32} y={y + 3} textAnchor="end" fontSize={10} fill={C.muted}>{Math.round(value)}</SvgText></>;
}

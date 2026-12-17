import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from 'recharts'

export default function Trend({ list }) {
  const data = list
    .filter((q) => q.completedAt)
    .sort((a, b) => a.completedAt.localeCompare(b.completedAt))
    .slice(-10)
    .map((q, i) => ({ attempt: i + 1, score: Math.round((100 * q.score) / q.count), title: q.title }))
  if (data.length < 2) return null
  return (
    <section className="panel mb-6">
      <h2 className="mb-5">Recent scores</h2>
      <ResponsiveContainer width="100%" height={165}>
        <AreaChart data={data} margin={{ right: 16, top: 12 }}>
          <XAxis dataKey="attempt" stroke="#898999" tickLine={false} fontSize={12} />
          <YAxis
            unit="%"
            domain={[0, 100]}
            stroke="#898999"
            axisLine={false}
            tickLine={false}
            fontSize={12}
          />
          <Tooltip
            contentStyle={{ background: 'var(--card)', borderRadius: 12 }}
            labelFormatter={(_, p) => p?.[0]?.payload.title}
          />
          <Area
            dataKey="score"
            name="Accuracy"
            unit="%"
            fill="#9072ff"
            fillOpacity={0.18}
            stroke="#8061fa"
            strokeWidth={3}
            dot={{ r: 4 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </section>
  )
}

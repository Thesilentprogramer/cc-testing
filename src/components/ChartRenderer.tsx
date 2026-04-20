import React, { useMemo } from 'react';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';

interface ChartSpec {
  title: string;
  type: 'bar' | 'line' | 'pie';
  xAxisKey: string;
  dataKeys: string[];
  aggregationMode: 'sum' | 'average';
}

interface Props {
  spec: ChartSpec;
  rawData: any[];
}

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316'];

const ChartRenderer: React.FC<Props> = ({ spec, rawData }) => {
  const chartData = useMemo(() => {
    if (!rawData || rawData.length === 0) return [];
    
    // Group and aggregate data
    const grouped: Record<string, any> = {};
    const { xAxisKey, dataKeys, aggregationMode } = spec;

    rawData.forEach(row => {
      let xVal = row[xAxisKey];
      if (xVal === undefined || xVal === null || xVal === '') {
        xVal = 'Unknown';
      }

      if (!grouped[xVal]) {
        grouped[xVal] = { [xAxisKey]: xVal, _count: 0 };
        dataKeys.forEach(k => grouped[xVal][k] = 0);
      }

      grouped[xVal]._count++;
      dataKeys.forEach(k => {
        const val = parseFloat(row[k]);
        if (!isNaN(val)) grouped[xVal][k] += val;
      });
    });

    // Finalize aggregations
    let finalData = Object.values(grouped).map(group => {
      if (aggregationMode === 'average') {
        const res = { ...group };
        dataKeys.forEach(k => {
          res[k] = parseFloat((res[k] / res._count).toFixed(2));
        });
        return res;
      } else {
        // Sum mode: just round to 2 decimals to avoid float issues
        const res = { ...group };
        dataKeys.forEach(k => {
            res[k] = parseFloat(res[k].toFixed(2));
        });
        return res;
      }
    });

    // For Pie Chart, we might only support one data key nicely or need to map it carefully
    // Also, sort by the first dataKey to show most important stuff first and limit to 20 to avoid clutter
    finalData.sort((a, b) => (b[dataKeys[0]] || 0) - (a[dataKeys[0]] || 0));
    
    if (finalData.length > 25) {
      finalData = finalData.slice(0, 25); 
    }

    return finalData;
  }, [rawData, spec]);

  if (chartData.length === 0) {
    return <div className="flex items-center justify-center h-64 text-gray-400">No data available for {spec.title}</div>;
  }

  const renderChart = () => {
    switch (spec.type) {
      case 'bar':
        return (
          <BarChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 20 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
            <XAxis dataKey={spec.xAxisKey} tick={{fontSize: 12}} tickMargin={10} angle={chartData.length > 8 ? -45 : 0} textAnchor={chartData.length > 8 ? "end" : "middle"} />
            <YAxis tick={{fontSize: 12}} />
            <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
            <Legend wrapperStyle={{ paddingTop: '20px' }} />
            {spec.dataKeys.map((key, i) => (
              <Bar key={key} dataKey={key} fill={COLORS[i % COLORS.length]} radius={[4, 4, 0, 0]} />
            ))}
          </BarChart>
        );
      case 'line':
        return (
          <LineChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 20 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
            <XAxis dataKey={spec.xAxisKey} tick={{fontSize: 12}} tickMargin={10} angle={chartData.length > 8 ? -45 : 0} textAnchor={chartData.length > 8 ? "end" : "middle"} />
            <YAxis tick={{fontSize: 12}} />
            <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
            <Legend wrapperStyle={{ paddingTop: '20px' }} />
            {spec.dataKeys.map((key, i) => (
              <Line key={key} type="monotone" dataKey={key} stroke={COLORS[i % COLORS.length]} strokeWidth={3} dot={{ r: 4, strokeWidth: 2 }} activeDot={{ r: 6 }} />
            ))}
          </LineChart>
        );
      case 'pie':
        // Pie charts typically represent a single data key distribution
        const pieDataKey = spec.dataKeys[0];
        return (
          <PieChart margin={{ top: 10, right: 10, left: 10, bottom: 10 }}>
            <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
            <Legend />
            <Pie
              data={chartData}
              dataKey={pieDataKey}
              nameKey={spec.xAxisKey}
              cx="50%"
              cy="50%"
              outerRadius={80}
              innerRadius={40}
              paddingAngle={2}
              label={({ cx, cy, midAngle, innerRadius, outerRadius, value, index }) => {
                const RADIAN = Math.PI / 180;
                const radius = 25 + innerRadius + (outerRadius - innerRadius);
                const x = cx + radius * Math.cos(-midAngle * RADIAN);
                const y = cy + radius * Math.sin(-midAngle * RADIAN);
                return (
                  <text x={x} y={y} fill={COLORS[index % COLORS.length]} textAnchor={x > cx ? 'start' : 'end'} dominantBaseline="central" fontSize="12">
                    {chartData[index][spec.xAxisKey]}: {value}
                  </text>
                );
              }}
            >
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
          </PieChart>
        );
      default:
        return <div>Unsupported chart type: {spec.type}</div>;
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 flex flex-col h-[400px]">
      <h3 className="font-semibold text-gray-800 mb-6 text-lg tracking-tight">{spec.title}</h3>
      <div className="flex-1 min-h-0">
        <ResponsiveContainer width="100%" height="100%">
          {renderChart()}
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default ChartRenderer;

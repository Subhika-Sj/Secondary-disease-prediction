import { useMemo } from 'react';

interface TrendChartProps {
    data: { date: string; value: number }[];
    title: string;
    color?: string;
}

const TrendChart = ({ data, title, color = "#2563eb" }: TrendChartProps) => {
    const points = useMemo(() => {
        if (data.length < 2) return "";
        const width = 600;
        const height = 200;
        const padding = 20;

        const maxVal = Math.max(...data.map(d => d.value), 1);
        const minVal = Math.min(...data.map(d => d.value), 0);
        const range = maxVal - minVal || 1;

        return data.map((d, i) => {
            const x = (i / (data.length - 1)) * (width - 2 * padding) + padding;
            const y = height - ((d.value - minVal) / range) * (height - 2 * padding) - padding;
            return `${x},${y}`;
        }).join(" ");
    }, [data]);

    if (data.length < 2) {
        return (
            <div className="bg-slate-50 border border-slate-100 p-8 rounded-3xl flex items-center justify-center">
                <p className="text-slate-400 text-sm font-medium">Insufficient data for trend analysis</p>
            </div>
        );
    }

    return (
        <div className="bg-white border border-slate-100 p-8 rounded-3xl shadow-sm">
            <h4 className="text-lg font-bold text-black mb-6">{title}</h4>
            <div className="relative h-48 w-full">
                <svg viewBox="0 0 600 200" className="w-full h-full overflow-visible">
                    {/* Grid lines */}
                    <line x1="20" y1="20" x2="20" y2="180" stroke="#f1f5f9" strokeWidth="2" />
                    <line x1="20" y1="180" x2="580" y2="180" stroke="#f1f5f9" strokeWidth="2" />
                    
                    {/* Area helper */}
                    <polyline
                        points={`${points} 580,180 20,180`}
                        fill={`${color}10`}
                    />
                    
                    {/* The Line */}
                    <polyline
                        points={points}
                        fill="none"
                        stroke={color}
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    />
                    
                    {/* Points */}
                    {data.map((d, i) => {
                        const width = 600;
                        const height = 200;
                        const padding = 20;
                        const maxVal = Math.max(...data.map(x => x.value), 1);
                        const minVal = Math.min(...data.map(x => x.value), 0);
                        const range = maxVal - minVal || 1;
                        const x = (i / (data.length - 1)) * (width - 2 * padding) + padding;
                        const y = height - ((d.value - minVal) / range) * (height - 2 * padding) - padding;

                        return (
                            <circle
                                key={i}
                                cx={x}
                                cy={y}
                                r="4"
                                fill="white"
                                stroke={color}
                                strokeWidth="2"
                                className="hover:r-6 cursor-pointer transition-all"
                            />
                        );
                    })}
                </svg>
            </div>
            <div className="flex justify-between mt-4">
                <span className="text-xs text-slate-400 font-bold">{new Date(data[0].date).toLocaleDateString()}</span>
                <span className="text-xs text-slate-400 font-bold">{new Date(data[data.length - 1].date).toLocaleDateString()}</span>
            </div>
        </div>
    );
};

export default TrendChart;

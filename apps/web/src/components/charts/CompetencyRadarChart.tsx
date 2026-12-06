import React from 'react';
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer
} from 'recharts';

export interface CompetencyRadarDatum {
  skill: string;
  current: number;
  required: number;
}

interface CompetencyRadarChartProps {
  data: CompetencyRadarDatum[];
  currentName?: string;
  requiredName?: string;
  heightClass?: string;
}

export function CompetencyRadarChart({
  data,
  currentName = 'Current Proficiency',
  requiredName = 'Target Requirement',
  heightClass = 'h-72'
}: CompetencyRadarChartProps) {
  return (
    <div className={`w-full ${heightClass}`}>
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart data={data} outerRadius="65%">
          <PolarGrid stroke="#9BA3B4" strokeOpacity={0.35} />
          <PolarAngleAxis dataKey="skill" tick={{ fill: '#8B909A', fontSize: 10 }} />
          <PolarRadiusAxis angle={30} domain={[0, 5]} tick={{ fill: '#8B909A', fontSize: 9 }} />
          <Radar
            name={currentName}
            dataKey="current"
            stroke="#C2410C"
            fill="#C2410C"
            fillOpacity={0.4}
          />
          <Radar
            name={requiredName}
            dataKey="required"
            stroke="#3B5B99"
            fill="#1B2A4A"
            fillOpacity={0.2}
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}

export default CompetencyRadarChart;

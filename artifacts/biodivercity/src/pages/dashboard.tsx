import * as React from "react";
import { Layout } from "@/components/layout";
import { PageHeader, Card, CardContent, CardTitle, CardHeader } from "@/components/ui";
import { useGetDashboardStats, useGetPipelineStats, useGetGradeDistribution } from "@workspace/api-client-react";
import { Building2, CheckCircle2, Clock, Users, ArrowRight } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell, PieChart, Pie, Cell as PieCell } from "recharts";
import { Link } from "wouter";

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useGetDashboardStats();
  const { data: pipeline, isLoading: pipeLoading } = useGetPipelineStats();
  const { data: grades, isLoading: gradesLoading } = useGetGradeDistribution();

  if (statsLoading || pipeLoading || gradesLoading) return <Layout><div className="animate-pulse h-64 bg-muted rounded-2xl" /></Layout>;

  const COLORS = ['#15803D', '#4ADE80', '#FACC15']; // Construction, Life, Ready

  return (
    <Layout>
      <PageHeader 
        title="Tableau de bord" 
        description="Aperçu global de l'activité de labellisation"
      >
        <Link href="/projects" className="inline-flex items-center justify-center rounded-xl text-sm font-medium transition-colors bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm h-11 px-6">
          Tous les dossiers <ArrowRight className="ml-2 h-4 w-4" />
        </Link>
      </PageHeader>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard title="Dossiers Totaux" value={stats?.totalProjects || 0} icon={<Building2 className="text-blue-500" />} />
        <StatCard title="Projets Certifiés" value={stats?.certifiedProjects || 0} icon={<CheckCircle2 className="text-green-500" />} />
        <StatCard title="En Cours d'Audit" value={stats?.pendingProjects || 0} icon={<Clock className="text-orange-500" />} />
        <StatCard title="Évaluateurs Actifs" value={stats?.activeEvaluators || 0} icon={<Users className="text-purple-500" />} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Pipeline des Dossiers</CardTitle>
          </CardHeader>
          <CardContent className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={pipeline} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                <XAxis dataKey="label" tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: '1px solid hsl(var(--border))', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  cursor={{ fill: 'hsl(var(--muted)/0.5)' }}
                />
                <Bar dataKey="count" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Répartition par Label</CardTitle>
          </CardHeader>
          <CardContent className="h-80 flex flex-col justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={[
                    { name: 'Construction', value: stats?.projectsByLabel?.construction || 0 },
                    { name: 'Life', value: stats?.projectsByLabel?.life || 0 },
                    { name: 'Ready', value: stats?.projectsByLabel?.ready || 0 },
                  ]}
                  cx="50%" cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {COLORS.map((color, index) => <PieCell key={`cell-${index}`} fill={color} />)}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Distribution des Notes par Axe (Projets Certifiés)</CardTitle>
          </CardHeader>
          <CardContent className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={grades} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                <XAxis dataKey="axisName" tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid hsl(var(--border))' }} />
                <Legend iconType="circle" />
                <Bar dataKey="gradeA" name="Note A" stackId="a" fill="hsl(var(--grade-a))" />
                <Bar dataKey="gradeB" name="Note B" stackId="a" fill="hsl(var(--grade-b))" />
                <Bar dataKey="gradeC" name="Note C" stackId="a" fill="hsl(var(--grade-c))" />
                <Bar dataKey="gradeD" name="Note D" stackId="a" fill="hsl(var(--grade-d))" />
                <Bar dataKey="gradeE" name="Note E" stackId="a" fill="hsl(var(--grade-e))" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}

function StatCard({ title, value, icon }: { title: string, value: number | string, icon: React.ReactNode }) {
  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex justify-between items-start">
          <div>
            <p className="text-sm font-medium text-muted-foreground mb-1">{title}</p>
            <h4 className="text-3xl font-display font-bold text-foreground">{value}</h4>
          </div>
          <div className="p-3 rounded-xl bg-muted/50">
            {icon}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

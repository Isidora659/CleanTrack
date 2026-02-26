import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import Layout from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Loader2, WashingMachine, AlertTriangle, CheckCircle } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { Tables } from "@/integrations/supabase/types";

export default function AdminMachines() {
  const [machines, setMachines] = useState<Tables<"machines">[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchMachines = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("machines")
      .select("*")
      .order("dom")
      .order("blok")
      .order("broj_masine");
    setMachines(data ?? []);
    setLoading(false);
  };

  useEffect(() => { fetchMachines(); }, []);

  const toggleStatus = async (machine: Tables<"machines">) => {
    const newStatus = machine.status === "ACTIVE" ? "OUT_OF_ORDER" : "ACTIVE";
    const { error } = await supabase
      .from("machines")
      .update({ status: newStatus })
      .eq("id", machine.id);
    if (error) {
      toast({ title: "Greška", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Uspešno", description: `Mašina #${machine.broj_masine} je sada ${newStatus === "ACTIVE" ? "aktivna" : "van upotrebe"}.` });
      fetchMachines();
    }
  };

  const groupedByDom = machines.reduce<Record<string, Tables<"machines">[]>>((acc, m) => {
    const key = m.blok ? `${m.dom} / ${m.blok}` : m.dom;
    (acc[key] ??= []).push(m);
    return acc;
  }, {});

  return (
    <Layout>
      <div className="space-y-6">
        <h1 className="text-2xl font-bold tracking-tight">Upravljanje mašinama</h1>

        {loading ? (
          <div className="flex justify-center py-12"><Loader2 className="animate-spin" /></div>
        ) : (
          Object.entries(groupedByDom).map(([group, groupMachines]) => (
            <Card key={group}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <WashingMachine className="w-5 h-5" />
                  {group}
                  <Badge variant="outline">{groupMachines.length} mašina</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>#</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Akcija</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {groupMachines.map((m) => (
                      <TableRow key={m.id}>
                        <TableCell className="font-medium">Mašina #{m.broj_masine}</TableCell>
                        <TableCell>
                          <Badge className={m.status === "ACTIVE"
                            ? "bg-green-100 text-green-800"
                            : "bg-red-100 text-red-800"
                          }>
                            {m.status === "ACTIVE" ? "Aktivna" : "Van upotrebe"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            size="sm"
                            variant={m.status === "ACTIVE" ? "destructive" : "default"}
                            className="gap-1"
                            onClick={() => toggleStatus(m)}
                          >
                            {m.status === "ACTIVE" ? (
                              <><AlertTriangle className="w-3 h-3" /> Isključi</>
                            ) : (
                              <><CheckCircle className="w-3 h-3" /> Aktiviraj</>
                            )}
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </Layout>
  );
}

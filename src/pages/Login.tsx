import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { WashingMachine, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function Login() {
  const [brojKartice, setBrojKartice] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!brojKartice.trim() || !password.trim()) {
      toast({ title: "Greška", description: "Popunite sva polja.", variant: "destructive" });
      return;
    }

    setLoading(true);
    try {
      await signIn(brojKartice, password);
      navigate("/dashboard");
    } catch {
      toast({ title: "Neuspešna prijava", description: "Proverite broj kartice i lozinku.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md shadow-xl border-0 bg-card">
        <CardHeader className="text-center space-y-4 pb-2">
          <div className="mx-auto w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center">
            <WashingMachine className="w-8 h-8 text-primary" />
          </div>
          <div>
            <CardTitle className="text-3xl font-bold tracking-tight">CleanTrack</CardTitle>
            <CardDescription className="text-base mt-1">
              Prijavite se sa brojem kartice ili korisničkim imenom
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="brojKartice">Broj kartice / Korisničko ime</Label>
              <Input
                id="brojKartice"
                placeholder="npr. 20210001"
                value={brojKartice}
                onChange={(e) => setBrojKartice(e.target.value)}
                required
                autoComplete="username"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Lozinka</Label>
              <Input
                id="password"
                type="password"
                placeholder="Unesite lozinku"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
              />
            </div>
            <Button type="submit" className="w-full h-11 text-base" disabled={loading}>
              {loading ? <Loader2 className="animate-spin" /> : "Prijavite se"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

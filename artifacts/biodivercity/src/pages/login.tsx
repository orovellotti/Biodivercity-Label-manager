import * as React from "react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Leaf, Lock, Mail } from "lucide-react";
import { Button, Input, Label } from "@/components/ui";
import { useLoginMutation } from "@/hooks/use-api";
import { useGetMe } from "@workspace/api-client-react";

const schema = z.object({
  email: z.string().email("Email invalide"),
  password: z.string().min(1, "Mot de passe requis"),
});

export default function Login() {
  const [, setLocation] = useLocation();
  const { data: user, isLoading } = useGetMe({ query: { retry: false } });
  const login = useLoginMutation();

  React.useEffect(() => {
    if (user) setLocation("/");
  }, [user, setLocation]);

  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" }
  });

  const onSubmit = (data: z.infer<typeof schema>) => {
    login.mutate({ data }, {
      onSuccess: () => setLocation("/")
    });
  };

  if (isLoading) return null;

  return (
    <div className="min-h-screen flex">
      <div className="flex-1 flex flex-col justify-center px-4 sm:px-6 lg:flex-none lg:w-[480px] xl:w-[560px] bg-background">
        <div className="mx-auto w-full max-w-sm">
          <div className="flex items-center gap-3 mb-8">
            <div className="h-12 w-12 rounded-xl bg-primary flex items-center justify-center shadow-lg shadow-primary/25">
              <Leaf className="h-7 w-7 text-primary-foreground" />
            </div>
            <h1 className="text-3xl font-display font-bold text-foreground">BiodiverCity</h1>
          </div>
          
          <h2 className="text-2xl font-bold tracking-tight text-foreground mb-2">Bienvenue</h2>
          <p className="text-muted-foreground mb-8">Connectez-vous pour gérer vos dossiers de labellisation.</p>

          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="space-y-4">
              <div>
                <Label htmlFor="email">Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
                  <Input 
                    id="email" 
                    type="email" 
                    className="pl-10" 
                    placeholder="nom@exemple.com"
                    {...form.register("email")} 
                  />
                </div>
                {form.formState.errors.email && (
                  <p className="text-sm text-destructive mt-1">{form.formState.errors.email.message}</p>
                )}
              </div>
              
              <div>
                <Label htmlFor="password">Mot de passe</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
                  <Input 
                    id="password" 
                    type="password" 
                    className="pl-10" 
                    placeholder="••••••••"
                    {...form.register("password")} 
                  />
                </div>
                {form.formState.errors.password && (
                  <p className="text-sm text-destructive mt-1">{form.formState.errors.password.message}</p>
                )}
              </div>
            </div>

            {login.error && (
              <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-xl text-sm text-destructive font-medium">
                Identifiants incorrects.
              </div>
            )}

            <Button type="submit" className="w-full h-12 text-base" disabled={login.isPending}>
              {login.isPending ? "Connexion..." : "Se connecter"}
            </Button>
          </form>
          
          <div className="mt-8 pt-8 border-t text-sm text-center text-muted-foreground">
            <p>Comptes démo : admin@biodivercity.fr / admin123</p>
          </div>
        </div>
      </div>
      
      <div className="hidden lg:block relative flex-1 bg-muted">
        <img
          src={`${import.meta.env.BASE_URL}images/auth-bg.png`}
          alt="Architecture and Nature"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
        <div className="absolute bottom-12 left-12 right-12 text-white">
          <h2 className="text-4xl font-display font-bold mb-4">La nature au cœur de l'immobilier.</h2>
          <p className="text-lg text-white/80 max-w-xl">
            La plateforme officielle pour l'évaluation et la certification BiodiverCity des projets de construction et d'aménagement.
          </p>
        </div>
      </div>
    </div>
  );
}

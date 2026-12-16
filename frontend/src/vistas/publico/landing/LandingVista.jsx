import { BarraLanding, HeroLanding, PieLanding } from '../../../componentes/publico/landing/CromoLanding';
import { BloqueDolores, BloqueEscenas, BloquePasos, BloquePreguntas } from '../../../componentes/publico/landing/BloquesLanding';
import SeccionRegistroLanding from '../../../componentes/publico/landing/SeccionRegistroLanding';
import { useRegistroLanding } from '../../../modulos/landing/hooks/useRegistroLanding';
import { useSeoLanding } from '../../../modulos/landing/hooks/useSeoLanding';
import '../../../estilos/publico/landing/landing.css';

export default function LandingVista() {
  const registro = useRegistroLanding();
  useSeoLanding();

  return (
    <div className="landing">
      <BarraLanding />
      <main>
        <HeroLanding />
        <BloqueDolores />
        <BloqueEscenas />
        <BloquePasos />
        <BloquePreguntas />
        <SeccionRegistroLanding registro={registro} />
      </main>
      <PieLanding />
    </div>
  );
}

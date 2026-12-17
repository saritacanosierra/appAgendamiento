import { Link } from 'react-router-dom';
import {
  ALT_LOGO_RITUAL,
  LOGO_RITUAL_MARCA,
  LOGO_RITUAL_PALABRA,
} from '../../constantes/marcaRitual';
import '../../../estilos/compartido/logo_ritual.css';

/**
 * @param {{
 *   variante?: 'completo' | 'palabra' | 'marca';
 *   a?: string;
 *   to?: string;
 *   className?: string;
 *   onClick?: () => void;
 * }} props
 */
export default function LogoRitual({
  variante = 'completo',
  a,
  to,
  className = '',
  onClick,
}) {
  const clases = ['logo-ritual', `logo-ritual--${variante}`, className].filter(Boolean).join(' ');

  const contenido = (
    <>
      {(variante === 'completo' || variante === 'marca') && (
        <img
          className="logo-ritual__marca"
          src={LOGO_RITUAL_MARCA}
          alt=""
          width={40}
          height={40}
          decoding="async"
        />
      )}
      {(variante === 'completo' || variante === 'palabra') && (
        <img
          className="logo-ritual__palabra"
          src={LOGO_RITUAL_PALABRA}
          alt={ALT_LOGO_RITUAL}
          width={160}
          height={38}
          decoding="async"
        />
      )}
      {variante === 'marca' && <span className="logo-ritual__sr">{ALT_LOGO_RITUAL}</span>}
    </>
  );

  if (to) {
    return (
      <Link className={clases} to={to} onClick={onClick} aria-label={ALT_LOGO_RITUAL}>
        {contenido}
      </Link>
    );
  }

  if (a) {
    return (
      <a className={clases} href={a} onClick={onClick} aria-label={ALT_LOGO_RITUAL}>
        {contenido}
      </a>
    );
  }

  return (
    <span className={clases} role="img" aria-label={ALT_LOGO_RITUAL}>
      {contenido}
    </span>
  );
}

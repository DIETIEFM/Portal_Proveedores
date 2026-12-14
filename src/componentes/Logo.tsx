import logoNegativo from '../assets/efm-logo-negativo.png'

/** Logotipo de Excellence Freights en negativo (texto blanco, símbolo dorado), para fondos azules. */
export function Logo({ className = 'marca__logo' }: { className?: string }) {
  return <img className={className} src={logoNegativo} alt="Excellence Freights" />
}

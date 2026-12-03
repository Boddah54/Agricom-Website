import React from 'react';
import { Award, Compass, Droplets, Users } from 'lucide-react';

const PILLARS = [
  {
    icon: Compass,
    title: 'Presença nos dois maiores polos',
    description:
      'Atuação estratégica com matriz em Irecê - BA e filial em Petrolina - PE, acompanhando de perto a realidade da agricultura irrigada e de sequeiro.',
  },
  {
    icon: Award,
    title: 'Curadoria técnica de fornecedores',
    description:
      'Trabalhamos exclusivamente com empresas reconhecidas em genética de sementes, fertilizantes especiais, controle biológico e irrigação.',
  },
  {
    icon: Droplets,
    title: 'Eficiência hídrica e nutricional',
    description:
      'Recomendações orientadas para fertirrigação, manejo de solo, janela de pulverização e equilíbrio fisiológico das lavouras.',
  },
  {
    icon: Users,
    title: 'Relacionamento próximo ao produtor',
    description:
      'Do planejamento do plantio à colheita, nossa equipe comercial e técnica caminha junto ao produtor rural para maximizar retorno por hectare.',
  },
];

export const AboutSection: React.FC = () => {
  return (
    <section id="sobre" className="py-16 sm:py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="ios-card rounded-[32px] p-7 sm:p-10 lg:p-12">
          <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            <div className="lg:col-span-5">
              <span className="inline-block px-3 py-1 rounded-full bg-[#EAF5EE] text-[#1B7A43] text-[12px] font-semibold uppercase tracking-wider">
                Sobre Nós
              </span>
              <h2 className="mt-3 text-3xl sm:text-4xl font-bold tracking-tight text-[#1D1D1F]">
                Compromisso sólido com a produtividade no campo.
              </h2>
              <p className="mt-4 text-[16px] leading-relaxed text-[#515154]">
                A <strong>Agricom Produtos Agrícolas LTDA</strong> nasceu com o propósito de
                entregar soluções confiáveis e tecnologia aplicada ao agronegócio regional.
                Entendemos as particularidades de cada safra — seja na olericultura intensiva
                de Irecê ou na fruticultura e horticultura irrigada do Vale do São Francisco.
              </p>
              <p className="mt-3 text-[15px] leading-relaxed text-[#6E6E73]">
                Mais do que fornecer insumos, construímos parcerias duradouras baseadas em
                agilidade logística, transparência comercial e suporte técnico qualificado.
              </p>
            </div>

            <div className="lg:col-span-7 grid sm:grid-cols-2 gap-4">
              {PILLARS.map((pillar) => {
                const Icon = pillar.icon;
                return (
                  <div
                    key={pillar.title}
                    className="rounded-3xl bg-[#F5F5F7] p-5 border border-black/[0.04]"
                  >
                    <div className="w-10 h-10 rounded-2xl bg-white border border-black/[0.06] flex items-center justify-center text-[#1B7A43] shadow-2xs">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="mt-4 text-[16px] font-semibold text-[#1D1D1F]">
                      {pillar.title}
                    </h3>
                    <p className="mt-1.5 text-[14px] leading-relaxed text-[#515154]">
                      {pillar.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

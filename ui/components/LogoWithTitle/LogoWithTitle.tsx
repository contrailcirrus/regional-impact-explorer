import { Typography } from 'antd';

import logoWhite from '../../assets/contrails_symbol_white.svg';

import './LogoWithTitle.scss';

const { Title } = Typography;

export const LogoWithTitle = () => {
  return (
    <div className="logo-container">
      <img src={logoWhite} alt="Contrails.org logo" className="logo-image" />
      <Title level={1} className="header-title">
        Regional Impact Explorer
      </Title>
    </div>
  );
};

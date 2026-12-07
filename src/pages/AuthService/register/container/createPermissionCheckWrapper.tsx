import { useEffect, useState } from 'react';
import type { ComponentType } from 'react';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import registerAjax from 'src/api/register';

const Abnormal = styled.div`
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  width: 100%;
  height: 450px;
  font-size: 15px;
  color: var(--color-text-title);
  > .Icon {
    font-size: 66px;
    color: var(--color-warning);
  }
`;

export default function createPermissionCheckWrapper<Props extends object>(Comp: ComponentType<Props>) {
  return function <PassedProps extends object>(props: PassedProps) {
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | undefined>();

    useEffect(() => {
      registerAjax
        .checkCreateCompany()
        .then(able => {
          if (able) {
            setLoading(false);
          } else {
            setError(_l('抱歉，操作过于频繁或者创建的组织已经达到上限，请升级版本！'));
            setLoading(false);
          }
        })
        .catch(error => {
          console.log(error);
          setLoading(false);
        });
    }, []);

    if (loading) {
      return <span />;
    }

    if (error) {
      return (
        <Abnormal>
          <Icon icon="error1" />
          <div className="mTop10">{error}</div>
        </Abnormal>
      );
    }

    return <Comp {...(props as unknown as Props)} />;
  };
}

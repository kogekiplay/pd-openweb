import { Component } from 'react';
import _ from 'lodash';
import styled from 'styled-components';
import { LoadDiv, ScrollView } from 'ming-ui';
import homeAppAjax from 'src/api/homeApp';
import ApplicationItem from 'mobile/AppHome/components/ApplicationItem';
import Back from '../components/Back';

interface RecordCollectProps { match?: { params?: { projectId?: string | undefined } } | undefined }
type MarkedApp = NonNullable<HapApi.MD.Web.Ajax.ResultModel.App.MyPlatformDto['markedAppItems']>[number];
interface RecordCollectState { loading: boolean; markedAppItems: MarkedApp[]; langItems: NonNullable<React.ComponentProps<typeof ApplicationItem>['myPlatformLang']> }

const Wrap = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-content: flex-start;
  padding: var(--space-4) 10px;
  height: 100%;
  background-color: var(--color-background-primary);
  .loadingWrap {
    width: 100%;
    height: 100dvh;
  }
`;

//  应用收藏
export default class RecordCollect extends Component<RecordCollectProps, RecordCollectState> {
  constructor(props: RecordCollectProps) {
    super(props);
    this.state = {
      loading: false,
      markedAppItems: [],
      langItems: [],
    };
  }

  override componentDidMount() {
    this.getData();
  }

  getData = () => {
    const { projectId } = _.get(this.props, 'match.params') || {};
    if (!projectId) return;

    this.setState({ loading: true });

    Promise.all([
      homeAppAjax.myPlatform({ projectId, containsLinks: true } as { projectId: string }),
      projectId ? homeAppAjax.myPlatformLang({ projectId, noCache: false }) : undefined,
    ])
      .then(result => {
        const [platformRes, langRes = []] = result;
        const { markedAppItems = [] } = platformRes;
        this.setState({
          markedAppItems: markedAppItems.filter(o => o && !(window.isMingDaoApp ? o.appDisplay : o.webMobileDisplay)),
          langItems: langRes,
          loading: false,
        });
      })
      .catch(() => {
        this.setState({ markedAppItems: [], loading: false });
      });
  };

  override render() {
    const { markedAppItems, langItems, loading } = this.state;

    return (
      <ScrollView options={{ overflow: { x: 'hidden' } }}>
        <Wrap>
          {loading ? (
            <div className="loadingWrap flexRow alignItemsCenter justifyContentCenter">
              <LoadDiv />
            </div>
          ) : (
            markedAppItems.map((item, index: number) => {
              return (
                <ApplicationItem
                  key={item.id}
                  direction="horizontal"
                  index={index}
                  radius={40}
                  iconSize={30}
                  data={item}
                  myPlatformLang={langItems}
                />
              );
            })
          )}

          <Back
            icon="home"
            onClick={() => {
              window.mobileNavigateTo('/mobile/dashboard');
            }}
          />
        </Wrap>
      </ScrollView>
    );
  }
}

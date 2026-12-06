export function loadFormIntegrationSdk() {
  if (window.isDingTalk || window.isWeLink || window.isWeiXin || window.isWxWork || window.isFeiShu) {
    void import('./integrationSdk').then(({ loadIntegrationSdk }) => loadIntegrationSdk()).catch(error => console.error(error));
  }
}

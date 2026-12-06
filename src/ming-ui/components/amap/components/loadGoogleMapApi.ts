let googleMapApiPromise: Promise<typeof import('@react-google-maps/api')> | undefined;

export default function loadGoogleMapApi(): Promise<ApiPayload> {
  if (!googleMapApiPromise) {
    googleMapApiPromise = import('@react-google-maps/api').catch(error => {
      googleMapApiPromise = undefined;
      throw error;
    });
  }

  return googleMapApiPromise;
}

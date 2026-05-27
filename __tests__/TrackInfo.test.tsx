import React from 'react';
import renderer from 'react-test-renderer';
import TrackInfo from '../src/components/TrackInfo';

it('renders track info normally', () => {
  const tree = renderer
    .create(<TrackInfo song="Test Song" artist="Artist Name" />)
    .toJSON();
  expect(tree).toMatchSnapshot();
});

it('renders advertisement state', () => {
  const tree = renderer.create(<TrackInfo isAd={true} />).toJSON();
  expect(tree).toMatchSnapshot();
});

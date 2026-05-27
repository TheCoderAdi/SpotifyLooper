import React from 'react';
import renderer from 'react-test-renderer';
import MiniPlayer from '../src/components/MiniPlayer';

it('renders mini player with track', () => {
  const tree = renderer
    .create(<MiniPlayer song="Some Song" artist="Some Artist" enabled={true} />)
    .toJSON();
  expect(tree).toMatchSnapshot();
});

it('renders mini player during ad', () => {
  const tree = renderer
    .create(<MiniPlayer isAd={true} enabled={false} />)
    .toJSON();
  expect(tree).toMatchSnapshot();
});

import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';

export default class ViewportErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unknown viewport error'
    };
  }

  handleReset = () => {
    this.setState({ hasError: false, errorMessage: '' });
    if (typeof this.props.onRetry === 'function') {
      this.props.onRetry();
    }
  };

  render() {
    if (this.state.hasError) {
      const { strings } = this.props;
      return (
        <View style={styles.container}>
          <Text style={styles.title}>{strings?.errorTitle || 'WebGL Viewport Error'}</Text>
          <Text style={styles.body}>{strings?.errorBody || 'An error occurred in the 3D scene.'}</Text>
          {Boolean(this.state.errorMessage) && (
            <Text style={styles.detail} numberOfLines={2}>{this.state.errorMessage}</Text>
          )}
          <Pressable onPress={this.handleReset} style={styles.button}>
            <Text style={styles.buttonText}>{strings?.retry || 'Rebuild Scene'}</Text>
          </Pressable>
        </View>
      );
    }
    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    height: 360,
    width: '100%',
    backgroundColor: '#0D131E',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    gap: 10
  },
  title: { color: '#F4F7FB', fontSize: 15, fontWeight: '800', textAlign: 'center' },
  body: { color: '#96A3B5', fontSize: 12, textAlign: 'center', lineHeight: 18 },
  detail: { color: '#F2B66D', fontSize: 10, textAlign: 'center' },
  button: {
    marginTop: 6,
    backgroundColor: '#6C8DFF',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10
  },
  buttonText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' }
});

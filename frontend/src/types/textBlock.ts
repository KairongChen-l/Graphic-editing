export type Point = [number, number];

export type TextStyle = {
  fontSize: number;
  color: string;
  bold: boolean;
  fontFamily: string;
  rotation: number;
  lineHeight: number;
};

export type TextBlock = {
  id: string;
  originalText: string;
  editedText: string;
  box: Point[];
  confidence: number;
  style: TextStyle;
  deleted?: boolean;
};
